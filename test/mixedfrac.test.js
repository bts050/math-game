// Grade 5 "Add and subtract mixed numbers" and "Multiply fractions": thousands
// of problems per tier, checked with exact fractions. Every step's equation
// holds, the steps lead to the answer, the answer is in simplest form, and
// Quick solve offers exactly one answer worth the right amount.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/bars.js', 'js/pictures.js', 'js/templates/shared.js',
  'js/templates/g5_mixed.js', 'js/templates/g5_multfrac.js']);
const N = 2000;
const MINUS = '−';
const { gcd, DEN_WORDS } = MG.tpl;

// Exact fractions as [top, bottom].
const norm = ([n, d]) => { const g = gcd(Math.abs(n), d) || 1; return [n / g, d / g]; };
const add = (a, b) => norm([a[0] * b[1] + b[0] * a[1], a[1] * b[1]]);
const sub = (a, b) => add(a, [-b[0], b[1]]);
const mul = (a, b) => norm([a[0] * b[0], a[1] * b[1]]);
const div = (a, b) => norm([a[0] * b[1], a[1] * b[0]]);
const same = (a, b) => a[0] * b[1] === b[0] * a[1];
const WORD_DEN = Object.fromEntries(Object.entries(DEN_WORDS).map(([d, [, pl]]) => [pl, +d]));

// '2 3/4', '3/4' or '7' (or a number) as a fraction; null if not one.
function value(t) {
  if (typeof t === 'number') return [t, 1];
  const m = /^(?:(\d+) )?(\d+)\/(\d+)$/.exec(t);
  if (m) return norm([(+(m[1] || 0)) * +m[3] + +m[2], +m[3]]);
  if (/^\d+$/.test(t)) return [+t, 1];
  return null;
}
const isSimplest = (label) => {
  const m = /(\d+)\/(\d+)$/.exec(label);
  return !m || (gcd(+m[1], +m[2]) === 1 && +m[1] < +m[2]);
};

// Evaluates an equation of numbers, fractions, + − × ÷ and a part word
// ('5 twelfths' is 5/12) left to right; true when both sides are equal.
function holds(eq) {
  const vals = [];
  for (const t of eq) {
    if (WORD_DEN[t]) { const v = vals.pop(); vals.push(div(v, [WORD_DEN[t], 1])); continue; }
    if (t === 'of') { vals.push('×'); continue; }
    const v = value(t);
    // a whole number then a fraction is a mixed number: '□ 3/4' filled in
    if (v && Array.isArray(vals[vals.length - 1])) { vals.push(add(vals.pop(), v)); continue; }
    vals.push(v || t);
  }
  const side = (toks) => {
    let v = toks[0];
    for (let i = 1; i < toks.length; i += 2) {
      const f = { '+': add, [MINUS]: sub, '×': mul, '÷': div }[toks[i]];
      assert.ok(f, `operator ${toks[i]} in ${eq.join(' ')}`);
      v = f(v, toks[i + 1]);
    }
    return v;
  };
  const i = vals.indexOf('=');
  return same(side(vals.slice(0, i)), side(vals.slice(i + 1)));
}

function checkSteps(p) {
  assert.ok(p.steps.length >= 2);
  assert.ok(p.speak && !/undefined|NaN|over \d/.test(p.speak), p.speak);
  for (const st of [...p.steps, p.solve]) {
    assert.ok(st.prompt && st.nudge, `${st.id} has a prompt and a nudge`);
    assert.ok(!/undefined|NaN/.test(st.prompt + st.nudge + JSON.stringify(st.eq || '')), `${st.id} text filled in`);
    if (st.kind === 'choice') {
      assert.ok(st.options.some((o) => o.id === st.correct));
      assert.strictEqual(new Set(st.options.map((o) => o.label)).size, st.options.length, `${st.id} labels distinct`);
      assert.ok(st.options.length >= 2);
    }
    if (st.kind === 'number') {
      assert.ok(Number.isInteger(st.answer) && st.answer >= 0 && String(st.answer).length <= (st.maxDigits || 3), `${st.id} answer ${st.answer}`);
      assert.strictEqual(st.eq.filter((t) => t === '□').length, 1);
      const filled = st.eq.map((t) => (t === '□' ? st.answer : t));
      if (filled.includes('=')) assert.ok(holds(filled), `${st.id}: ${filled.join(' ')}`);
    }
    if (st.work && st.work.eq && st.work.eq.includes('=')) assert.ok(holds(st.work.eq), `${st.id} work: ${st.work.eq.join(' ')}`);
  }
  // Quick solve: four answers, exactly one worth the answer
  const opts = p.solve.options;
  assert.strictEqual(opts.length, 4, 'four answers');
  const right = opts.find((o) => o.id === p.solve.correct);
  assert.strictEqual(right.label, p.data.answer);
  const ans = value(p.data.answer);
  for (const o of opts) {
    if (o === right) continue;
    const v = value(o.label);
    assert.ok(v && v[0] > 0, `wrong answer ${o.label} is a positive number`);
    assert.ok(!same(v, ans), `${o.label} is not worth the answer ${p.data.answer}`);
  }
  assert.ok(holds(p.final.eq), `final: ${p.final.eq.join(' ')}`);
  assert.ok(isSimplest(p.data.answer), `answer ${p.data.answer} in simplest form`);
  const html = MG.pictures.html(p.picture);
  assert.ok(html.length > 100 && !/undefined|NaN|null/.test(html), 'picture drawn');
  assert.ok(html.includes('class="q">?'), 'the answer is a ?');
  assert.ok(!html.includes(`fb-label">${MG.util.fractions(p.data.answer)}<`), 'picture never shows the answer');
  JSON.parse(JSON.stringify(p));
}

test('Mixed numbers: every tier, add and subtract, with the right regrouping', () => {
  const tpl = MG.templates['g5.mixed_numbers'];
  for (const tier of [1, 2, 3]) {
    const forms = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      assert.strictEqual(p.skill, 'g5.mixed_numbers');
      checkSteps(p);
      forms.add(p.data.form);
      const [q1, op, q2] = p.prompt.eq;
      const v1 = value(q1);
      const v2 = value(q2);
      const truth = op === '+' ? add(v1, v2) : sub(v1, v2);
      assert.ok(same(truth, value(p.data.answer)), `${q1} ${op} ${q2} = ${p.data.answer}`);
      assert.ok(truth[0] > truth[1], 'answer is more than 1');
      const d1 = +q1.split('/')[1];
      const d2 = +q2.split('/')[1];
      const related = d1 % d2 === 0 || d2 % d1 === 0;
      assert.strictEqual(related, tier === 1, `denominators ${d1} and ${d2} at tier ${tier}`);
      const byId = (id) => p.steps.filter((s) => s.id === id);
      const L = d1 === d2 ? d1 : byId('common')[0].answer;
      assert.strictEqual(L, d1 * d2 / gcd(d1, d2), 'smallest common denominator');
      assert.ok(L <= 24);
      assert.strictEqual(byId('rename').length, [d1, d2].filter((d) => d !== L).length);
      const regroup = byId('regroup').length === 1;
      if (tier === 1) assert.ok(!regroup);
      if (tier === 3) assert.ok(regroup);
      if (op === MINUS) assert.strictEqual(byId('enough')[0].correct, regroup ? 'no' : 'yes');
      // the last step gives the whole number of the answer
      const last = p.steps[p.steps.length - 1];
      assert.strictEqual(last.id, 'whole_answer');
      assert.strictEqual(last.answer, Math.floor(truth[0] / truth[1]));
      const simp = byId('simplify')[0];
      if (simp) assert.ok(p.data.answer.endsWith(simp.options.find((o) => o.id === simp.correct).label));
      // fraction parts of the problem are in simplest form
      assert.ok(isSimplest(q1) && isSimplest(q2));
    }
    const want = { 1: ['add', 'sub'], 2: ['add', 'sub', 'addRegroup', 'subRegroup'], 3: ['addRegroup', 'subRegroup'] }[tier];
    assert.strictEqual([...forms].sort().join(), want.sort().join(), `forms at tier ${tier}`);
  }
});

test('Multiply fractions: every tier, the method steps and the answer', () => {
  const tpl = MG.templates['g5.multiply_fractions'];
  for (const tier of [1, 2, 3]) {
    const forms = new Set();
    for (let i = 0; i < N; i++) {
      const p = tpl.generate(tier);
      assert.strictEqual(p.skill, 'g5.multiply_fractions');
      checkSteps(p);
      forms.add(p.data.form);
      const [a, op, b] = p.prompt.eq;
      assert.strictEqual(op, '×');
      const truth = mul(value(a), value(b));
      assert.ok(same(truth, value(p.data.answer)), `${a} × ${b} = ${p.data.answer}`);
      const byId = (id) => p.steps.find((s) => s.id === id);
      if (p.data.form === 'ofWhole') {
        assert.strictEqual(truth[1], 1, 'a whole-number answer');
        assert.strictEqual(byId('n_parts').answer, truth[0]);
      }
      if (p.data.form.startsWith('fracFrac')) {
        const top = byId('tops').answer;
        const bottom = byId('bottoms').answer;
        assert.ok(same([top, bottom], truth));
        assert.strictEqual(!!byId('simplify'), gcd(top, bottom) > 1);
      }
      if (p.data.form === 'improper') {
        assert.ok(truth[0] > truth[1] && truth[1] > 1, 'more than 1, not whole');
        assert.strictEqual(byId('how_many_wholes').answer, Math.floor(truth[0] / truth[1]));
        assert.strictEqual(byId('left_over').answer, truth[0] % truth[1]);
      }
      if (p.data.form === 'mixedWhole') {
        assert.strictEqual(truth[1], 1);
        assert.strictEqual(byId('add_parts').answer, truth[0]);
      }
    }
    const want = { 1: ['ofWhole'], 2: ['fracFrac', 'fracFracSimplify'], 3: ['improper', 'mixedWhole'] }[tier];
    assert.strictEqual([...forms].sort().join(), want.sort().join(), `forms at tier ${tier}`);
  }
});

test('Fractions read aloud: mixed numbers and fractions as words', () => {
  assert.strictEqual(MG.tpl.sayFractions('2 3/4 plus 1/2'), '2 and 3 fourths plus 1 half');
  assert.strictEqual(MG.tpl.sayFractions('5/12'), '5 twelfths');
});
