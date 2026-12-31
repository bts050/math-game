// Decimals: thousands of problems per tier, exact numbers (no 0.30000000004),
// every step's equation holds, and the steps follow the method.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/templates/shared.js', 'js/templates/g5_decimals.js']);
const N = 3000;
const MINUS = '−';
const PLACES = { ones: 0, tenths: 1, hundredths: 2, thousandths: 3, one: 0, tenth: 1, hundredth: 2, thousandth: 3 };

// Every number as an exact count of hundred-thousandths, from its written form.
const SCALE = 5;
function exact(x) {
  const [w, d = ''] = String(x).split('.');
  assert.ok(d.length <= 3, `at most 3 decimal places: ${x}`);
  return BigInt(w + d.padEnd(SCALE, '0'));
}
const ONE = 10n ** BigInt(SCALE);
// Evaluates left to right; "735 hundredths" is 7.35.
function side(t) {
  const v = [];
  for (let i = 0; i < t.length; i++) {
    if (typeof t[i] === 'number' && PLACES[t[i + 1]] !== undefined) { v.push(exact(t[i]) / 10n ** BigInt(PLACES[t[i + 1]])); i++; continue; }
    v.push(typeof t[i] === 'number' ? exact(t[i]) : t[i]);
  }
  let r = v[0];
  for (let i = 1; i < v.length; i += 2) {
    const op = v[i]; const x = v[i + 1];
    if (op === '+') r += x;
    else if (op === MINUS) r -= x;
    else if (op === '×') r = (r * x) / ONE;
    else if (op === '÷') { assert.strictEqual((r * ONE) % x, 0n, 'divides exactly'); r = (r * ONE) / x; }
    else throw new Error(`op ${op}`);
  }
  return r;
}
function holds(eq) {
  const i = eq.indexOf('=');
  return side(eq.slice(0, i)) === side(eq.slice(i + 1));
}
const clean = (x) => typeof x !== 'number' || String(x) === String(Number(x.toFixed(3)));

test('Decimals: every tier makes good problems, and the steps follow the method', () => {
  const tpl = MG.templates['g5.decimals'];
  const kinds = { 1: ['digitValue', 'round'], 2: ['add', 'sub'], 3: ['mulSmall', 'divSmall', 'mul10', 'div10'] };
  assert.strictEqual(MG.skills.byId('g5.decimals').status, 'ready');
  for (const tier of [1, 2, 3]) {
    const seen = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      const { form, n, answer } = p.data;
      seen.add(form);
      assert.ok(p.steps.length >= 2 && p.speak && p.prompt.question);
      assert.ok(n > 0 && answer > 0, `${form}: ${n} → ${answer}`);
      for (const st of [...p.steps, p.solve]) {
        assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
        for (const t of st.eq || []) assert.ok(clean(t), `${st.id}: ${t} is written exactly`);
        if (st.kind === 'number') {
          assert.ok(clean(st.answer), `${st.id} answer ${st.answer}`);
          assert.strictEqual(st.eq.filter((t) => t === '□').length, 1);
          assert.ok(String(st.answer).length <= st.maxDigits, `${st.id}: ${st.answer} fits the keypad`);
          if (!Number.isInteger(st.answer)) assert.ok(st.decimal, `${st.id} offers the decimal point`);
          if (st.eq.includes('=')) assert.ok(holds(st.eq.map((t) => (t === '□' ? st.answer : t))), `${st.id}: ${st.eq.join(' ')} with ${st.answer}`);
        } else {
          assert.ok(st.options.some((o) => o.id === st.correct));
          assert.strictEqual(new Set(st.options.map((o) => o.label)).size, st.options.length, `${st.id} labels distinct`);
        }
      }
      assert.strictEqual(p.solve.answer, answer);
      assert.ok(p.solve.decimal, 'quick solve offers the decimal point');
      const last = p.steps[p.steps.length - 1];
      assert.strictEqual(last.answer, answer, 'the last step is the answer');
      if (form === 'round') {
        const { k } = p.data;
        assert.strictEqual(p.final.eq[1], '≈');
        const c = Math.round(n * 10 ** (k + 1));
        assert.strictEqual(answer, (Math.floor(c / 10) + (c % 10 >= 5 ? 1 : 0)) / 10 ** k, `${n} to ${k} places`);
        assert.ok(String(n).split('.')[1].length === k + 1);
      } else if (form === 'digitValue') {
        const d = p.final.eq[0];
        assert.ok(String(n).includes(String(d)));
      } else {
        assert.ok(holds(p.final.eq), `final ${p.final.eq.join(' ')}`);
      }
      if (form === 'add' || form === 'sub') {
        assert.strictEqual(p.steps.map((s) => s.id).join(), 'parts_a,parts_b,whole_calc,back_to_decimal');
      }
      if (form === 'mul10' || form === 'div10') assert.strictEqual(p.steps[0].id, 'shift');
    }
    assert.strictEqual([...seen].sort().join(), [...kinds[tier]].sort().join(), `kinds at tier ${tier}`);
  }
});
