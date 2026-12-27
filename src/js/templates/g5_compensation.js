// templates/g5_compensation.js: Grade 5, "Mental math by compensation"
// (Dimensions Math 5A chapter 2). Use a round number close to the one in the
// problem, then make up for the difference:
//   4768 + 999 = 4768 + 1000 − 1      5230 − 98 = 5230 − 100 + 2
//   49 × 8 = 50 × 8 − 1 × 8           25 × 99 = 25 × 100 − 25
//
// Tiers: 1 add or subtract a number just under 100 or 1000 (98, 99, 998, 999)
//        2 add or subtract a number near any hundred or thousand (397, 2998, 602)
//        3 multiply a number near a ten or hundred (49 × 8, 199 × 6, 25 × 99)

(() => {
  const { MINUS, randInt, pick, shuffle } = MG.tpl;
  const VERSION = 1;
  const digits = (n) => String(n).length;
  const num = (id, prompt, eq, answer, nudge) => ({ id, kind: 'number', prompt, eq, answer, nudge, maxDigits: Math.max(3, digits(answer)), work: null });

  // "Which round number is b close to?": the round number and two others.
  function nearStep(b, R, step) {
    const others = [R + step, R - step, R * 10, R / 10].filter((x) => x > 0 && x !== R && Number.isInteger(x) && Math.abs(x - b) > Math.abs(R - b));
    const options = shuffle([R, ...shuffle(others).slice(0, 2)]).map((x) => ({ id: String(x), label: String(x) }));
    return {
      id: 'near',
      kind: 'choice',
      prompt: `${b} is close to a round number. Which one?`,
      options,
      correct: String(R),
      nudge: `Which number ending in zeros is only a little away from ${b}?`,
      work: null,
    };
  }

  const howFar = (b, R) => (b < R
    ? num('how_far', `How far is ${b} from ${R}?`, [R, MINUS, b, '=', '□'], R - b, `Count on from ${b} to ${R}.`)
    : num('how_far', `How far is ${b} from ${R}?`, [b, MINUS, R, '=', '□'], b - R, `Count on from ${R} to ${b}.`));

  const signStep = (fixOp, why) => ({
    id: 'sign',
    kind: 'choice',
    prompt: `${why} To make up for it, do you add or subtract?`,
    options: MG.tpl.signOptions(),
    correct: fixOp,
    nudge: fixOp === '+' ? 'You took away too much, so give some back: add.' : 'You put in too much, so take the extra away: subtract.',
    work: null,
  });

  // a + b or a − b with b close to the round number R.
  function addSub(a, op, b, R, step, form) {
    const d = Math.abs(R - b);
    const first = op === '+' ? a + R : a - R;
    const fixOp = op === '+' ? (b < R ? MINUS : '+') : (b < R ? '+' : MINUS);
    const answer = op === '+' ? a + b : a - b;
    const verb = op === '+' ? 'added' : 'took away';
    const why = `${b} ${b < R ? 'is less than' : 'is more than'} ${R}, so you ${verb} ${d} too ${b < R ? 'many' : 'few'}.`;
    return {
      form, a, op, b, answer,
      steps: [
        nearStep(b, R, step),
        howFar(b, R),
        num('round_op', `${op === '+' ? 'Add' : 'Subtract'} ${R} instead.`, [a, op, R, '=', '□'], first,
          op === '+' ? `Add ${R} to ${a}: only the ${R >= 1000 ? 'thousands' : 'hundreds'} and up change.` : `Take ${R} from ${a}: only the ${R >= 1000 ? 'thousands' : 'hundreds'} and up change.`),
        signStep(fixOp, why),
        num('fix', `Now make up for the ${d}.`, [first, fixOp, d, '=', '□'], answer, fixOp === '+' ? `Count on ${d} from ${first}.` : `Count back ${d} from ${first}.`),
      ],
    };
  }

  // Tier 1: + or − 98, 99, 998, 999.
  function nearPower(rng) {
    const R = pick([100, 1000], rng);
    const b = R - randInt(1, 2, rng);
    const op = rng() < 0.5 ? '+' : MINUS;
    const a = op === '+' ? randInt(R === 100 ? 120 : 1200, 8999, rng) : randInt(b + (R === 100 ? 150 : 600), 9999, rng);
    return addSub(a, op, b, R, R === 100 ? 10 : 100, op === '+' ? 'addNear' : 'subNear');
  }

  // Tier 2: + or − a number near any hundred or thousand (397, 2998, 602).
  function nearRound(rng) {
    const big = rng() < 0.4;
    const step = big ? 1000 : 100;
    const R = randInt(2, 9, rng) * step;
    const d = randInt(1, big ? 3 : 4, rng);
    const b = rng() < 0.8 ? R - d : R + d;
    const op = rng() < 0.5 ? '+' : MINUS;
    const a = op === '+' ? randInt(1000, 9999, rng) : randInt(b + 300, b + 6000, rng);
    if (op === MINUS && a > 99999) return nearRound(rng);
    return addSub(a, op, b, R, step, op === '+' ? 'addRound' : 'subRound');
  }

  // Tier 3: b × m with b close to a round number: 49 × 8 = 50 × 8 − 8.
  function times(rng) {
    let b; let R; let m; let step;
    const kind = pick(['ten', 'ten', 'hundred', 'ninetyNine'], rng);
    if (kind === 'ten') {
      step = 10;
      R = randInt(2, 9, rng) * 10;
      b = R + pick([-2, -1, -1, 1, 2], rng);
      m = randInt(3, 9, rng);
    } else if (kind === 'hundred') {
      step = 100;
      R = randInt(1, 9, rng) * 100;
      b = R + pick([-2, -1, -1, 1], rng);
      m = randInt(3, 9, rng);
    } else {
      step = 10;
      R = 100;
      b = pick([99, 99, 98, 101], rng);
      m = randInt(11, 60, rng);
      if (m % 10 === 0) m += 1;
    }
    const d = Math.abs(R - b);
    const round = R * m;
    const extra = d * m;
    const fixOp = b < R ? MINUS : '+';
    const answer = b * m;
    return {
      form: kind === 'ninetyNine' ? 'timesHundred' : 'times', a: b, op: '×', b: m, answer,
      steps: [
        nearStep(b, R, step),
        howFar(b, R),
        num('round_op', `Multiply ${R} by ${m} instead.`, [R, '×', m, '=', '□'], round, `${R / step} × ${m}, then put the ${step === 10 ? 'zero' : 'zeros'} back.`),
        num('extra', `Each of the ${m} groups is ${d} ${b < R ? 'too big' : 'too small'}. How much is that in all?`, [d, '×', m, '=', '□'], extra,
          d === 1 ? `${m} groups of 1.` : `${m} groups of ${d}.`),
        signStep(fixOp, `${R} × ${m} is ${b < R ? 'too much' : 'too little'}.`),
        num('fix', `Now make up for the ${extra}.`, [round, fixOp, extra, '=', '□'], answer, fixOp === '+' ? `Add ${extra} to ${round}.` : `Take ${extra} away from ${round}.`),
      ],
    };
  }

  function generate(tier, rng = Math.random) {
    const p = tier === 1 ? nearPower(rng) : tier === 2 ? nearRound(rng) : times(rng);
    const eq = [p.a, p.op, p.b, '=', '?'];
    const words = { '+': 'plus', [MINUS]: 'minus', '×': 'times' };
    const picture = p.op === '×'
      ? { kind: 'jump', start: 0, jumps: p.b <= 9 ? Array(p.b).fill(`+${p.a}`) : [`${p.a} × ${p.b}`], dir: 'right' }
      : { kind: 'jump', start: p.a, jumps: [`${p.op}${p.b}`], dir: p.op === '+' ? 'right' : 'left' };
    return {
      skill: 'g5.compensation',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq, question: 'Use a round number to work it out.' },
      speak: `${p.a} ${words[p.op]} ${p.b}. Use a round number to work it out.`,
      data: { form: p.form, eq, answer: p.answer },
      steps: p.steps,
      solve: {
        id: 'solve',
        kind: 'number',
        prompt: 'What is the answer?',
        eq: [p.a, p.op, p.b, '=', '□'],
        answer: p.answer,
        maxDigits: Math.max(3, digits(p.answer)),
        nudge: 'Use the round number close by, then make up for the difference.',
      },
      final: { eq: [p.a, p.op, p.b, '=', p.answer] },
      picture,
    };
  }

  MG.templates['g5.compensation'] = { version: VERSION, tiers: 3, generate };
})();
