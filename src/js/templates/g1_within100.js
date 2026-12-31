// templates/g1_within100.js: Grade 1, "Add and subtract within 100"
// (Dimensions Math 1B chapters 13 and 17). The method: keep tens with tens
// and ones with ones. With a 2-digit number, split it into tens and ones,
// add or take away the tens first, then the ones. When the ones go past a ten
// (or there are not enough ones), go to the ten first:
//   34 + 25 → 25 is 20 and 5, 34 + 20 = 54, 54 + 5 = 59
//   36 + 27 → 36 + 20 = 56, 56 + 4 = 60, 60 + 3 = 63
//   52 − 27 → 52 − 20 = 32, 32 − 2 = 30, 30 − 5 = 25
//
// Tiers: 1 within 40: add or take away ones (34 + 5) or tens (34 + 20),
//          the ones never going past a ten
//        2 within 100: the same, and two 2-digit numbers (34 + 25, 68 − 23)
//        3 two 2-digit numbers where the ones go past a ten (36 + 27, 52 − 27)

(() => {
  const { MINUS, randInt, pick } = MG.tpl;
  const VERSION = 1;
  const num = (id, prompt, eq, answer, nudge, work = null) => ({ id, kind: 'number', prompt, eq, answer, nudge, work });
  const verb = (plus) => (plus ? 'Add' : 'Take away');

  // 34 + 5 or 47 − 5: work with the ones, then put the tens back.
  function onesOnly(max) {
    return (rng) => {
      for (;;) {
        const plus = rng() < 0.5;
        const a = randInt(11, max - 1, rng);
        const at = Math.floor(a / 10); const ao = a % 10;
        const b = randInt(1, 9, rng);
        const r = plus ? ao + b : ao - b;
        if (r < 0 || r > 9) continue;
        if (!plus && r === ao) continue;
        const ans = 10 * at + r;
        if (ans > max) continue;
        const op = plus ? '+' : MINUS;
        return {
          form: 'onesOnly', plus, a, b, ans,
          steps: [
            num('add_ones', `${verb(plus)} the ones first. ${a} has ${ao} ${ao === 1 ? 'one' : 'ones'}.`, [ao, op, b, '=', '□'], r,
              plus ? `Count on ${b} from ${ao}.` : `Count back ${b} from ${ao}.`),
            num('put_together', `The tens stay the same: ${10 * at}. Put the tens and ones together.`, [10 * at, '+', r, '=', '□'], ans,
              `${at} tens and ${r} ${r === 1 ? 'one' : 'ones'}.`, { bond: { whole: ans, parts: [10 * at, r] } }),
          ],
        };
      }
    };
  }

  // 34 + 20 or 47 − 20: work with the tens, the ones stay the same.
  function tensOnly(max) {
    return (rng) => {
      for (;;) {
        const plus = rng() < 0.5;
        const a = randInt(11, max - 1, rng);
        const at = Math.floor(a / 10); const ao = a % 10;
        const bt = randInt(1, 8, rng);
        const t = plus ? at + bt : at - bt;
        if (t < 1 || 10 * t + ao > max) continue;
        const ans = 10 * t + ao;
        const op = plus ? '+' : MINUS;
        return {
          form: 'tensOnly', plus, a, b: 10 * bt, ans,
          steps: [
            num('tens_digits', `${10 * bt} is ${bt} ${bt === 1 ? 'ten' : 'tens'}. ${verb(plus)} the tens: ${a} has ${at} ${at === 1 ? 'ten' : 'tens'}.`, [at, op, bt, '=', '□'], t,
              plus ? `Count on ${bt} from ${at}.` : `Count back ${bt} from ${at}.`),
            num('put_together', `The ones stay the same: ${ao}. Put the tens and ones together.`, [10 * t, '+', ao, '=', '□'], ans,
              `${t} tens and ${ao} ${ao === 1 ? 'one' : 'ones'}.`, { bond: { whole: ans, parts: [10 * t, ao] } }),
          ],
        };
      }
    };
  }

  // 25 is 20 and 5.
  const splitStep = (b) => num('tens_and_ones', `Split ${b} into tens and ones.`, [b, '=', '□', '+', b % 10], b - (b % 10),
    `The tens digit of ${b} is ${Math.floor(b / 10)}.`, { bond: { whole: b, parts: [b - (b % 10), b % 10] } });
  const tensFirst = (a, b, plus) => num('tens_part', `${verb(plus)} the tens first.`, [a, plus ? '+' : MINUS, b - (b % 10), '=', '□'],
    plus ? a + b - (b % 10) : a - b + (b % 10), plus ? `Count on by tens from ${a}.` : `Count back by tens from ${a}.`);

  // 34 + 25 or 68 − 23: the ones never go past a ten.
  function twoDigit(rng) {
    for (;;) {
      const plus = rng() < 0.5;
      const a = randInt(12, 98, rng);
      const b = randInt(11, 89, rng);
      const ao = a % 10; const bo = b % 10;
      if (bo === 0) continue;
      if (plus ? (a + b > 99 || ao + bo > 9) : (a - b < 1 || ao < bo)) continue;
      const ans = plus ? a + b : a - b;
      const mid = plus ? a + b - bo : a - b + bo;
      return {
        form: 'twoDigit', plus, a, b, ans,
        steps: [
          splitStep(b),
          tensFirst(a, b, plus),
          num('ones_next', `Now ${plus ? 'add' : 'take away'} the ones.`, [mid, plus ? '+' : MINUS, bo, '=', '□'], ans,
            plus ? `Count on ${bo} from ${mid}.` : `Count back ${bo} from ${mid}.`),
        ],
      };
    }
  }

  // 36 + 27 or 52 − 27: the ones go past a ten, so go to the ten first.
  function regroup(rng) {
    for (;;) {
      const plus = rng() < 0.5;
      const a = randInt(12, 98, rng);
      const b = randInt(12, 89, rng);
      const ao = a % 10; const bo = b % 10;
      if (bo === 0 || ao === 0) continue;
      if (plus ? (a + b > 99 || ao + bo <= 10) : (a - b < 1 || ao >= bo)) continue;
      const ans = plus ? a + b : a - b;
      const mid = plus ? a + b - bo : a - b + bo;
      const ten = plus ? mid - (mid % 10) + 10 : mid - (mid % 10);
      const first = plus ? ten - mid : mid - ten; // to the ten
      const rest = bo - first;
      const steps = [splitStep(b), tensFirst(a, b, plus)];
      if (plus) {
        steps.push(
          num('to_next_ten', `${mid} + ${bo} goes past ${ten}. First go to ${ten}.`, [mid, '+', '□', '=', ten], first, `${mid % 10} and what make 10?`),
          num('split', `Split ${bo} into ${first} and the rest.`, [bo, '=', first, '+', '□'], rest, `${bo} take away ${first}.`, { bond: { whole: bo, parts: [first, rest] } }),
          num('ten_plus', `Add the rest to ${ten}.`, [ten, '+', rest, '=', '□'], ans, `${ten / 10} tens and ${rest} ${rest === 1 ? 'one' : 'ones'}.`),
        );
      } else {
        steps.push(
          num('back_to_ten', `${mid} has only ${mid % 10} ${mid % 10 === 1 ? 'one' : 'ones'}, not enough to take away ${bo}. First go back to ${ten}.`, [mid, MINUS, '□', '=', ten], first,
            `Take away the ones of ${mid}.`),
          num('split', `Split ${bo} into ${first} and the rest.`, [bo, '=', first, '+', '□'], rest, `${bo} take away ${first}.`, { bond: { whole: bo, parts: [first, rest] } }),
          num('ten_minus', `Take the rest away from ${ten}.`, [ten, MINUS, rest, '=', '□'], ans, `Count back ${rest} from ${ten}.`),
        );
      }
      return { form: 'regroup', plus, a, b, ans, steps };
    }
  }

  const TIER = {
    1: [onesOnly(40), tensOnly(40)],
    2: [onesOnly(99), tensOnly(99), twoDigit, twoDigit],
    3: [regroup, regroup, twoDigit],
  };

  const blocks = (n) => ({ tens: Math.floor(n / 10), ones: n % 10, label: n });

  function generate(tier, rng = Math.random) {
    const p = pick(TIER[tier], rng)(rng);
    const op = p.plus ? '+' : MINUS;
    const eq = [p.a, op, p.b, '=', '?'];
    const question = p.plus ? 'Add the numbers.' : 'Subtract.';
    return {
      skill: 'g1.within_100',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq, question },
      speak: `${p.a} ${p.plus ? 'plus' : 'minus'} ${p.b} equals what number?`,
      data: { form: p.form, eq, answer: p.ans },
      steps: p.steps,
      solve: {
        id: 'solve',
        kind: 'number',
        prompt: question,
        eq: [p.a, op, p.b, '=', '□'],
        answer: p.ans,
        nudge: 'Tens with tens, ones with ones.',
      },
      final: { eq: [p.a, op, p.b, '=', p.ans] },
      picture: { kind: 'blocks', items: [blocks(p.a), blocks(p.b)], op },
    };
  }

  MG.templates['g1.within_100'] = { version: VERSION, tiers: 3, generate };
})();
