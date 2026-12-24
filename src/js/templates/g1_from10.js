// templates/g1_from10.js: Grade 1, "Subtract: count back and from 10"
// (Dimensions Math 1A chapters 4 and 7, and 1B chapter 17).
// Counting back: take away 1, 2 or 3 by counting back.
// Subtracting from 10: 14 − 6 → are there 6 ones in 14? No, only 4. Split 14
// into 10 and 4, take 6 from the 10 (4 left), put it with the 4: 4 + 4 = 8.
//
// Tiers: 1 count back 1, 2 or 3 (within 20)
//        2 subtract from 10 (14 − 6), now and then enough ones (17 − 3)
//        3 subtract from a ten with bigger numbers (52 − 7 → 42 and 10,
//          10 − 7 = 3, 42 + 3 = 45), mixed with tier 2 kinds

(() => {
  const { MINUS, randInt, pick } = MG.tpl;
  const VERSION = 1;

  function countBack(rng) {
    const b = randInt(1, 3, rng);
    const a = randInt(b + 3, 20, rng);
    const steps = [{
      id: 'start',
      kind: 'choice',
      prompt: 'Which number do you count back from?',
      options: [{ id: 'a', label: String(a) }, { id: 'b', label: String(b) }],
      correct: 'a',
      nudge: 'Start with the number you take away from: the first number.',
      work: null,
    }];
    for (let i = 1; i <= b; i++) {
      steps.push({
        id: 'count',
        kind: 'number',
        prompt: i === 1 ? `Count back 1 from ${a}.` : 'Count back 1 more.',
        eq: [a - i + 1, MINUS, 1, '=', '□'],
        answer: a - i,
        nudge: `What number comes just before ${a - i + 1}?`,
        work: null,
      });
    }
    return { form: 'countBack', a, b, steps, question: 'Count back to subtract.' };
  }

  const enoughStep = (a, b, ones, yes) => ({
    id: 'enough',
    kind: 'choice',
    prompt: `${a} has ${ones} ones. Can you take ${b} away from the ${ones} ones?`,
    options: [{ id: 'yes', label: 'Yes' }, { id: 'no', label: 'No' }],
    correct: yes ? 'yes' : 'no',
    nudge: `Compare ${ones} and ${b}. You can take ${b} away only if there are at least ${b} ones.`,
    work: null,
  });

  // Not enough ones: split a into 10 and the rest, take b from the 10.
  function fromTen(a, b) {
    const ones = a % 10;
    const rest = a - 10;
    const left = 10 - b;
    return {
      form: a < 20 ? 'from10' : 'fromTen',
      a, b,
      question: 'Subtract from 10.',
      steps: [
        enoughStep(a, b, ones, false),
        {
          id: 'split',
          kind: 'number',
          prompt: `Make a number bond: split ${a} into 10 and the other part.`,
          eq: [10, '+', '□', '=', a],
          answer: rest,
          nudge: a < 20 ? `${a} is 1 ten and ${ones} ones.` : `${a} take away 10 is one ten less.`,
          work: { bond: { whole: a, parts: [10, rest] } },
        },
        {
          id: 'from_ten',
          kind: 'number',
          prompt: `Take ${b} away from the 10.`,
          eq: [10, MINUS, b, '=', '□'],
          answer: left,
          nudge: `${b} and what make 10?`,
          work: null,
        },
        {
          id: 'put_back',
          kind: 'number',
          prompt: `Put what is left with the other part.`,
          eq: [left, '+', rest, '=', '□'],
          answer: left + rest,
          nudge: `Start at ${Math.max(left, rest)} and count on ${Math.min(left, rest)}.`,
          work: null,
        },
      ],
    };
  }

  // Enough ones: take b from the ones, then put them back with the 10.
  function enoughOnes(a, b) {
    const ones = a % 10;
    const tens = a - ones;
    return {
      form: 'enoughOnes',
      a, b,
      question: 'Subtract from 10, or from the ones?',
      steps: [
        enoughStep(a, b, ones, true),
        {
          id: 'ones',
          kind: 'number',
          prompt: `Take ${b} away from the ${ones} ones.`,
          eq: [ones, MINUS, b, '=', '□'],
          answer: ones - b,
          nudge: `Count back ${b} from ${ones}.`,
          work: null,
        },
        {
          id: 'put_back',
          kind: 'number',
          prompt: `Put the ones that are left with the ${tens}.`,
          eq: [tens, '+', ones - b, '=', '□'],
          answer: a - b,
          nudge: `${tens} and ${ones - b} ones.`,
          work: null,
        },
      ],
    };
  }

  const teenFromTen = (rng) => {
    const a = randInt(11, 18, rng);
    return fromTen(a, randInt(a - 9, 9, rng));
  };
  const teenEnough = (rng) => {
    const a = randInt(13, 19, rng);
    return enoughOnes(a, randInt(1, (a % 10) - 1, rng));
  };
  function bigFromTen(rng) {
    for (;;) {
      const a = randInt(21, 98, rng);
      const ones = a % 10;
      if (ones === 9) continue;
      return fromTen(a, randInt(ones + 1, 9, rng));
    }
  }

  function generate(tier, rng = Math.random) {
    const p = tier === 1 ? countBack(rng)
      : tier === 2 ? (rng() < 0.75 ? teenFromTen(rng) : teenEnough(rng))
        : pick([bigFromTen, bigFromTen, teenFromTen, teenEnough], rng)(rng);
    const answer = p.a - p.b;
    const eq = [p.a, MINUS, p.b, '=', '?'];
    return {
      skill: 'g1.subtract_from_ten',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq, question: p.question },
      speak: `${p.a} minus ${p.b}. ${p.question}`,
      data: { form: p.form, eq, answer },
      steps: p.steps,
      solve: {
        id: 'solve',
        kind: 'number',
        prompt: 'What is the answer?',
        eq: [p.a, MINUS, p.b, '=', '□'],
        answer,
        nudge: p.form === 'countBack' ? 'Count back from the first number.' : 'Are there enough ones? If not, take it away from the 10.',
      },
      final: { eq: [p.a, MINUS, p.b, '=', answer] },
      picture: { kind: 'counters', eq },
    };
  }

  MG.templates['g1.subtract_from_ten'] = { version: VERSION, tiers: 3, generate };
})();
