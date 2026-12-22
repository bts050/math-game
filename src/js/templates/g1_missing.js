// templates/g1_missing.js: Grade 1, "Missing numbers and + or −" (priority skill).
// The method: find the whole, make a number bond, then use the related fact
// (whole − part, or part + part) to find the box.
//
// Tiers: 1 one box: 17 − □ = 9, □ + 5 = 12, 8 + □ = 13, □ − 5 = 8 (within 20)
//        2 choose the sign: 14 ○ 3 = 17 (more or less? then + or −)
//        3 boxes on both sides of =: 11 + 4 = □ − 4, 8 + 5 = 10 + □

(() => {
  const { MINUS, randInt, pick, signChoice, signOptions } = MG.tpl;
  const VERSION = 1;

  // An equation x op y = z with exactly one box, as { eq, whole, parts, answer }.
  // `form` says where the box is: 'minusPart' a − □ = c, 'plusFirst' □ + b = c,
  // 'plusSecond' a + □ = c, 'minusWhole' □ − b = c.
  function oneBox(form, whole, p1, p2) {
    switch (form) {
      case 'minusPart': return { eq: [whole, MINUS, '□', '=', p2], whole, known: p2, answer: p1, boxIsWhole: false };
      case 'plusFirst': return { eq: ['□', '+', p2, '=', whole], whole, known: p2, answer: p1, boxIsWhole: false };
      case 'plusSecond': return { eq: [p1, '+', '□', '=', whole], whole, known: p1, answer: p2, boxIsWhole: false };
      case 'minusWhole': return { eq: ['□', MINUS, p1, '=', p2], whole: '□', known: p1, other: p2, answer: whole, boxIsWhole: true };
    }
    return null;
  }

  // The three method steps for a one-box equation: whole, sign, related fact.
  function oneBoxSteps(b, prefix = '') {
    const numbers = b.eq.filter((t) => typeof t === 'number' || t === '□');
    const wholeLabel = b.boxIsWhole ? '□' : String(b.whole);
    const parts = b.boxIsWhole ? [b.known, b.other] : [b.known, '□'];
    const bond = { whole: b.boxIsWhole ? '□' : b.whole, parts };
    const related = b.boxIsWhole ? [b.known, '+', b.other, '=', '□'] : [b.whole, MINUS, b.known, '=', '□'];
    return [
      {
        id: `${prefix}whole`,
        kind: 'choice',
        prompt: 'Which one is the whole?',
        options: numbers.map((t, i) => ({ id: `o${i}`, label: String(t), whole: String(t) === wholeLabel })),
        correct: `o${numbers.findIndex((t) => String(t) === wholeLabel)}`,
        nudge: b.eq.includes(MINUS)
          ? 'In a take-away fact, the whole is the number you start with.'
          : 'In an adding fact, the whole is the number after the =.',
        work: { bond },
      },
      signChoice(b.boxIsWhole ? '+' : MINUS, b.boxIsWhole
        ? 'The box is the whole. To find a whole, put the parts together.'
        : 'The box is a part. To find a part, start with the whole and take away (subtract) the other part.', {
        prompt: b.boxIsWhole ? 'The box is the whole. Do you add or subtract to find it?' : 'The box is a part. Do you add or subtract to find the missing part?',
      }),
      {
        id: `${prefix}related`,
        kind: 'number',
        prompt: 'Use the related fact to work out the box.',
        eq: related,
        answer: b.answer,
        nudge: b.boxIsWhole
          ? `Start at ${Math.max(b.known, b.other)} and count on ${Math.min(b.known, b.other)}.`
          : `Think: ${b.known} and what make ${b.whole}?`,
        work: null,
      },
    ];
  }

  function splitWhole(min, max, rng) {
    let whole, p1, p2;
    do {
      whole = randInt(min, max, rng);
      p1 = randInt(1, whole - 1, rng);
      p2 = whole - p1;
    } while (p1 === p2);
    return [whole, p1, p2];
  }

  const QUESTION = 'What number goes in the box?';

  function tier1(rng) {
    const [whole, p1, p2] = splitWhole(6, 20, rng);
    const b = oneBox(pick(['minusPart', 'plusFirst', 'plusSecond', 'minusWhole'], rng), whole, p1, p2);
    return {
      prompt: { kind: 'equation', eq: b.eq, question: QUESTION },
      data: { form: 'oneBox', eq: b.eq, answer: b.answer },
      steps: oneBoxSteps(b),
      solve: { id: 'solve', kind: 'number', prompt: QUESTION, eq: b.eq, answer: b.answer, nudge: 'Which number is the whole? Is the box the whole or a part?' },
      final: { eq: b.eq.map((t) => (t === '□' ? b.answer : t)) },
    };
  }

  function tier2(rng) {
    const [whole, p1, p2] = splitWhole(6, 20, rng);
    const plus = rng() < 0.5;
    // plus: p1 ○ p2 = whole; minus: whole ○ p1 = p2
    const eq = plus ? [p1, '○', p2, '=', whole] : [whole, '○', p1, '=', p2];
    const [start, end] = plus ? [p1, whole] : [whole, p2];
    const sign = plus ? '+' : MINUS;
    return {
      prompt: { kind: 'equation', eq, question: 'Do you add (+) or subtract (−)?' },
      data: { form: 'sign', eq, answer: sign },
      steps: [
        {
          id: 'compare',
          kind: 'choice',
          prompt: `Is ${end} more or less than ${start}?`,
          options: [{ id: 'more', label: 'More' }, { id: 'less', label: 'Less' }],
          correct: plus ? 'more' : 'less',
          nudge: `Which comes later when you count: ${start} or ${end}?`,
          work: null,
        },
        signChoice(sign, plus
          ? `We start at ${start} and end up with more. Adding makes more.`
          : `We start at ${start} and end up with less. Subtracting (taking away) makes less.`, {
          prompt: plus ? 'It gets bigger. Do you add or subtract?' : 'It gets smaller. Do you add or subtract?',
        }),
      ],
      solve: {
        id: 'solve',
        kind: 'choice',
        prompt: 'Which sign goes in the circle?',
        options: signOptions(),
        correct: sign,
        nudge: 'Does the number get bigger or smaller?',
      },
      final: { eq: eq.map((t) => (t === '○' ? sign : t)) },
    };
  }

  function tier3(rng) {
    // Left side is worked out first; the right side has the box.
    // left = a op b; right is one of: □ − d, c + □, □ + d
    for (;;) {
      const leftPlus = rng() < 0.6;
      let a, b, left;
      if (leftPlus) {
        a = randInt(2, 12, rng); b = randInt(2, 9, rng); left = a + b;
      } else {
        a = randInt(8, 20, rng); b = randInt(1, a - 3, rng); left = a - b;
      }
      if (left < 3 || left > 20) continue;
      const leftEq = [a, leftPlus ? '+' : MINUS, b];
      const form = pick(['minusWhole', 'plusSecond', 'plusFirst'], rng);
      let box, other;
      if (form === 'minusWhole') { other = randInt(1, 9, rng); box = left + other; }
      else { other = randInt(1, left - 1, rng); box = left - other; }
      if (box === other || other === left || box > 20 || box < 1) continue;
      // right side tokens and the one-box equation "right = left" turned round
      const right = form === 'minusWhole' ? ['□', MINUS, other] : form === 'plusSecond' ? [other, '+', '□'] : ['□', '+', other];
      const eq = [...leftEq, '=', ...right];
      const b1 = form === 'minusWhole'
        ? oneBox('minusWhole', box, other, left)
        : oneBox(form, left, form === 'plusSecond' ? other : box, form === 'plusSecond' ? box : other);
      const steps = [
        {
          id: 'left',
          kind: 'number',
          prompt: 'First work out the side with no box.',
          eq: [...leftEq, '=', '□'],
          answer: left,
          nudge: 'Both sides of = are worth the same. Work out the side you can.',
          work: { eq: b1.eq },
        },
        ...oneBoxSteps(b1, 'r_'),
      ];
      return {
        prompt: { kind: 'equation', eq, question: QUESTION },
        data: { form: 'bothSides', eq, answer: box },
        steps,
        solve: { id: 'solve', kind: 'number', prompt: QUESTION, eq, answer: box, nudge: 'Work out the side with no box first.' },
        final: { eq: eq.map((t) => (t === '□' ? box : t)) },
      };
    }
  }

  function speakEq(eq) {
    return eq.map((t) => ({ '+': 'plus', [MINUS]: 'minus', '=': 'equals', '□': 'box', '○': 'circle', '?': 'what' }[t] ?? String(t))).join(' ');
  }

  function generate(tier, rng = Math.random) {
    const p = tier === 1 ? tier1(rng) : tier === 2 ? tier2(rng) : tier3(rng);
    return {
      skill: 'g1.missing_numbers',
      tier,
      version: VERSION,
      speak: `${speakEq(p.prompt.eq)}. ${p.prompt.question}`,
      ...p,
      picture: { kind: 'counters', eq: p.prompt.eq },
    };
  }

  MG.templates['g1.missing_numbers'] = { version: VERSION, tiers: 3, generate };
})();
