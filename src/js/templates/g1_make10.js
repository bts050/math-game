// templates/g1_make10.js: Grade 1, "Add: count on and make 10" (Dimensions
// Math 1A chapters 3 and 6, and making the next ten in 1B chapter 13).
// Counting on: start with the bigger number and count on the smaller one.
// Making 10: 9 + 4 → 9 needs 1 to make 10, split 4 into 1 and 3, 10 + 3 = 13.
//
// Tiers: 1 count on 1, 2 or 3 (within 20)
//        2 make 10 with 9, 8 or 7 (9 + 4, 3 + 8), and three numbers where two
//          make 10 (7 + 5 + 3 → 7 and 3 make 10, 10 + 5 = 15)
//        3 choose which number to make 10 with (6 + 7), and make the next
//          ten with bigger numbers (47 + 5 → 47 + 3 = 50, 50 + 2 = 52)

(() => {
  const { randInt, pick, shuffle } = MG.tpl;
  const VERSION = 1;

  // a + b in a random order, with big the larger
  const order = (big, small, rng) => (rng() < 0.5 ? [big, small] : [small, big]);

  function countOn(rng) {
    const small = randInt(1, 3, rng);
    const big = randInt(4, 20 - small, rng);
    const [a, b] = order(big, small, rng);
    const steps = [{
      id: 'start',
      kind: 'choice',
      prompt: 'Which number do you start counting from?',
      options: shuffle([{ id: 'big', label: String(big) }, { id: 'small', label: String(small) }], rng),
      correct: 'big',
      nudge: 'Start with the bigger number. Then count on the smaller one.',
      work: null,
    }];
    for (let i = 1; i <= small; i++) {
      steps.push({
        id: 'count',
        kind: 'number',
        prompt: i === 1 ? `Count on 1 from ${big}.` : 'Count on 1 more.',
        eq: [big + i - 1, '+', 1, '=', '□'],
        answer: big + i,
        nudge: `What number comes just after ${big + i - 1}?`,
        work: null,
      });
    }
    return { form: 'countOn', a, b, steps, question: 'Count on to add.' };
  }

  // Make the ten T (10, or the next ten after big) with big, then add the rest.
  function makeTen(big, small, a, b, withWhich, rng) {
    const T = Math.ceil((big + 1) / 10) * 10;
    const need = T - big;
    const rest = small - need;
    const steps = [];
    if (withWhich) {
      steps.push({
        id: 'which',
        kind: 'choice',
        prompt: 'Which number do you make 10 with?',
        options: shuffle([{ id: 'big', label: String(big) }, { id: 'small', label: String(small) }], rng),
        correct: 'big',
        nudge: `Make 10 with the number that is closer to 10. It needs less to make 10.`,
        work: null,
      });
    }
    steps.push(
      {
        id: 'need',
        kind: 'number',
        prompt: `How many more does ${big} need to make ${T}?`,
        eq: [big, '+', '□', '=', T],
        answer: need,
        nudge: `Count on from ${big} to ${T}.`,
        work: null,
      },
      {
        id: 'split',
        kind: 'number',
        prompt: `Make a number bond: split ${small} into ${need} and the other part.`,
        eq: [need, '+', '□', '=', small],
        answer: rest,
        nudge: `${need} and what make ${small}?`,
        work: { bond: { whole: small, parts: [need, rest] } },
      },
      {
        id: 'ten_plus',
        kind: 'number',
        prompt: `Now add the other part to ${T}.`,
        eq: [T, '+', rest, '=', '□'],
        answer: T + rest,
        nudge: T === 10 ? `10 and ${rest} make a number in the teens.` : `${T} is ${T / 10} tens. Add ${rest} ones.`,
        work: null,
      },
    );
    return { form: T === 10 ? (withWhich ? 'which' : 'make10') : 'nextTen', a, b, steps, question: T === 10 ? 'Make 10 to add.' : 'Make the next ten to add.' };
  }

  // Three numbers, two of which make 10.
  function three(rng) {
    let x, c;
    do {
      x = randInt(1, 9, rng);
      c = randInt(2, 9, rng);
    } while (x === 5 || c === x || c === 10 - x);
    const nums = shuffle([x, 10 - x, c], rng);
    const pairs = [[0, 1], [0, 2], [1, 2]].map(([i, j]) => [nums[i], nums[j]]);
    const right = pairs.findIndex(([p, q]) => p + q === 10);
    return {
      form: 'three',
      nums,
      question: 'Make 10 to add.',
      steps: [
        {
          id: 'pair',
          kind: 'choice',
          prompt: 'Which two numbers make 10?',
          options: pairs.map(([p, q], i) => ({ id: `p${i}`, label: `${p} and ${q}` })),
          correct: `p${right}`,
          nudge: 'Number bonds of 10: 1 and 9, 2 and 8, 3 and 7, 4 and 6.',
          work: { eq: [x, '+', 10 - x, '=', 10] },
        },
        {
          id: 'ten_plus',
          kind: 'number',
          prompt: 'Now add the third number to the 10.',
          eq: [10, '+', c, '=', '□'],
          answer: 10 + c,
          nudge: `10 and ${c} make a number in the teens.`,
          work: null,
        },
      ],
    };
  }

  function tier2(rng) {
    if (rng() < 0.3) return three(rng);
    for (;;) {
      const big = randInt(7, 9, rng);
      const small = randInt(2, 9, rng);
      if (big + small <= 10 || small > big) continue;
      const [a, b] = order(big, small, rng);
      return makeTen(big, small, a, b, false, rng);
    }
  }

  function tier3(rng) {
    if (rng() < 0.5) {
      for (;;) {
        const big = randInt(6, 9, rng);
        const small = randInt(3, big - 1, rng);
        if (big + small <= 10) continue;
        const [a, b] = order(big, small, rng);
        return makeTen(big, small, a, b, true, rng);
      }
    }
    for (;;) {
      const big = randInt(21, 89, rng);
      const small = randInt(3, 9, rng);
      if ((big % 10) + small <= 10 || big % 10 === 0) continue;
      return makeTen(big, small, big, small, false, rng);
    }
  }

  function generate(tier, rng = Math.random) {
    const p = tier === 1 ? countOn(rng) : tier === 2 ? tier2(rng) : tier3(rng);
    const nums = p.nums || [p.a, p.b];
    const answer = nums.reduce((s, x) => s + x, 0);
    const left = nums.flatMap((x, i) => (i ? ['+', x] : [x]));
    const eq = [...left, '=', '?'];
    return {
      skill: 'g1.make_ten',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq, question: p.question },
      speak: `${nums.join(' plus ')}. ${p.question}`,
      data: { form: p.form, eq, answer },
      steps: p.steps,
      solve: {
        id: 'solve',
        kind: 'number',
        prompt: 'What is the answer?',
        eq: [...left, '=', '□'],
        answer,
        nudge: { countOn: 'Start with the bigger number and count on.', three: 'Find two numbers that make 10 first.' }[p.form]
          || 'Make 10 first: how many more does the bigger number need?',
      },
      final: { eq: [...left, '=', answer] },
      picture: { kind: 'counters', eq },
    };
  }

  MG.templates['g1.make_ten'] = { version: VERSION, tiers: 3, generate };
})();
