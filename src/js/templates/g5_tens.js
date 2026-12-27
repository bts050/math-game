// templates/g5_tens.js: Grade 5, "Multiply and divide by tens" (Dimensions
// Math 5A chapters 1 and 3). Multiplying by 10, 100 or 1000 moves every digit
// 1, 2 or 3 places to the left (dividing: to the right). For a multiple of ten,
// split it first: 34 × 300 = 34 × 3 × 100, and 4800 ÷ 60 = 480 ÷ 6.
//
// Tiers: 1 × or ÷ by 10, 100, 1000 (47 × 100, 5300 ÷ 100)
//        2 × or ÷ by a multiple of 10 or 100 (34 × 300, 4800 ÷ 60)
//        3 both numbers multiples of ten (400 × 60, 72,000 ÷ 900)

(() => {
  const { randInt, pick } = MG.tpl;
  const VERSION = 1;
  const POW = [1, 10, 100, 1000, 10000];
  const digits = (n) => String(n).length;

  const zerosStep = (by) => ({
    id: 'zeros',
    kind: 'number',
    prompt: `How many zeros does ${by} have?`,
    eq: [by, '→', '□', 'zeros'],
    answer: digits(by) - 1,
    nudge: `Count the 0s at the end of ${by}.`,
    work: null,
  });

  function shiftStep(k, left) {
    const opt = (n, l) => ({ id: `${l ? 'L' : 'R'}${n}`, label: `${n} ${n === 1 ? 'place' : 'places'} to the ${l ? 'left' : 'right'}` });
    const options = [opt(k, left), opt(k, !left), opt(k === 3 ? 2 : k + 1, left)];
    return {
      id: 'shift',
      kind: 'choice',
      prompt: left ? 'When you multiply, which way do the digits move?' : 'When you divide, which way do the digits move?',
      options: MG.tpl.shuffle(options),
      correct: options[0].id,
      nudge: left
        ? `Multiplying makes the number bigger, so the digits move to the left: one place for each zero.`
        : `Dividing makes the number smaller, so the digits move to the right: one place for each zero.`,
      work: null,
    };
  }

  const num = (id, prompt, eq, answer, nudge, work = null) => ({ id, kind: 'number', prompt, eq, answer, nudge, maxDigits: Math.max(3, digits(answer)), work });

  // Tier 1: 47 × 100 or 5300 ÷ 100.
  function byPower(rng) {
    const k = randInt(1, 3, rng);
    const by = POW[k];
    if (rng() < 0.55) {
      const a = rng() < 0.5 ? randInt(2, 99, rng) : randInt(101, 999, rng);
      return {
        form: 'mul10', a, op: '×', by, answer: a * by,
        steps: [zerosStep(by), shiftStep(k, true),
          num('tens_result', `Move each digit of ${a} ${k} ${k === 1 ? 'place' : 'places'} to the left.`, [a, '×', by, '=', '□'], a * by,
            `Write ${a}, then ${k} ${k === 1 ? 'zero' : 'zeros'} after it.`)],
      };
    }
    const q = rng() < 0.5 ? randInt(2, 99, rng) : randInt(101, 999, rng);
    const a = q * by;
    return {
      form: 'div10', a, op: '÷', by, answer: q,
      steps: [zerosStep(by), shiftStep(k, false),
        num('tens_result', `Move each digit of ${a} ${k} ${k === 1 ? 'place' : 'places'} to the right.`, [a, '÷', by, '=', '□'], q,
          `Take ${k} ${k === 1 ? 'zero' : 'zeros'} off the end of ${a}.`)],
    };
  }

  const splitStep = (mult, by) => num('split_tens', `Write ${mult} as a number times ${by}.`, [mult, '=', '□', '×', by], mult / by,
    `How many ${by}s make ${mult}?`);

  // Tier 2: 34 × 300 = 34 × 3 × 100, or 4800 ÷ 60 = 480 ÷ 6.
  function byMultiple(rng) {
    const by = pick([10, 100], rng);
    const m = randInt(2, 9, rng);
    const mult = m * by;
    if (rng() < 0.5) {
      const a = rng() < 0.7 ? randInt(11, 99, rng) : randInt(101, 499, rng);
      return {
        form: 'mulMult', a, op: '×', by: mult, answer: a * mult,
        steps: [splitStep(mult, by),
          num('times_small', `First multiply ${a} by ${m}.`, [a, '×', m, '=', '□'], a * m, `${a} × ${m}: multiply the ones, then the tens.`),
          num('tens_result', `Now multiply by ${by}.`, [a * m, '×', by, '=', '□'], a * mult, `Write ${a * m}, then ${digits(by) - 1} ${by === 10 ? 'zero' : 'zeros'} after it.`)],
      };
    }
    let q;
    do q = randInt(2, by === 10 ? 99 : 60, rng); while (q % 10 === 0 && rng() < 0.6);
    const a = q * mult;
    return {
      form: 'divMult', a, op: '÷', by: mult, answer: q,
      steps: [splitStep(mult, by),
        num('div_ten_first', `First divide ${a} by ${by}.`, [a, '÷', by, '=', '□'], a / by, `Take ${digits(by) - 1} ${by === 10 ? 'zero' : 'zeros'} off the end of ${a}.`),
        num('div_small', `Now divide by ${m}.`, [a / by, '÷', m, '=', '□'], q, `${m} times what makes ${a / by}?`)],
    };
  }

  // Tier 3: 400 × 60 = 4 × 6 and 3 zeros; 72,000 ÷ 900 = 720 ÷ 9.
  function bothTens(rng) {
    if (rng() < 0.5) {
      const s1 = randInt(2, 9, rng);
      const s2 = rng() < 0.75 ? randInt(2, 9, rng) : randInt(11, 25, rng);
      const z1 = randInt(1, 2, rng);
      const z2 = randInt(1, 2, rng);
      const x = s1 * POW[z1];
      const y = s2 * POW[z2];
      const z = z1 + z2;
      const basic = s1 * s2;
      return {
        form: 'mulBoth', a: x, op: '×', by: y, answer: x * y,
        steps: [
          num('basic_fact', `Leave the zeros for now. Multiply ${s1} by ${s2}.`, [s1, '×', s2, '=', '□'], basic, `Use your times tables: ${s1} × ${s2}.`),
          num('count_zeros', `How many zeros are at the end of ${x} and ${y} together?`, [z1, '+', z2, '=', '□'], z, `${x} has ${z1}, ${y} has ${z2}.`),
          num('tens_result', `Put ${z} zeros after ${basic}.`, [basic, '×', POW[z], '=', '□'], x * y,
            `Write ${basic}, then ${z} zeros.${basic % 10 === 0 ? ` Keep the 0 that is already in ${basic}.` : ''}`),
        ],
      };
    }
    const s = randInt(2, 9, rng);
    const z = randInt(1, 2, rng);
    const divisor = s * POW[z];
    const t = rng() < 0.7 ? randInt(2, 9, rng) : randInt(11, 30, rng);
    const w = randInt(0, 2, rng);
    const q = t * POW[w];
    const a = divisor * q;
    if (a > 999999 || q < 2) return bothTens(rng);
    return {
      form: 'divBoth', a, op: '÷', by: divisor, answer: q,
      steps: [
        zerosStep(divisor),
        num('cross_zeros', `Take ${z} ${z === 1 ? 'zero' : 'zeros'} off both numbers. What is ${a} divided by ${POW[z]}?`, [a, '÷', POW[z], '=', '□'], a / POW[z],
          `Take ${z} ${z === 1 ? 'zero' : 'zeros'} off the end of ${a}.`),
        num('div_small', `Now divide by ${s}.`, [a / POW[z], '÷', s, '=', '□'], q, `${s} times what makes ${a / POW[z]}? Use the times table for ${s}.`),
      ],
    };
  }

  function generate(tier, rng = Math.random) {
    const p = tier === 1 ? byPower(rng) : tier === 2 ? byMultiple(rng) : bothTens(rng);
    const eq = [p.a, p.op, p.by, '=', '?'];
    const question = p.op === '×' ? 'Multiply.' : 'Divide.';
    return {
      skill: 'g5.tens',
      tier,
      version: VERSION,
      prompt: { kind: 'equation', eq, question },
      speak: `${p.a} ${p.op === '×' ? 'times' : 'divided by'} ${p.by}. ${question}`,
      data: { form: p.form, eq, answer: p.answer },
      steps: p.steps,
      solve: {
        id: 'solve',
        kind: 'number',
        prompt: 'What is the answer?',
        eq: [p.a, p.op, p.by, '=', '□'],
        answer: p.answer,
        maxDigits: Math.max(3, digits(p.answer)),
        nudge: p.op === '×' ? 'Multiply without the zeros, then put all the zeros back.' : 'Take the same number of zeros off both numbers, then divide.',
      },
      final: { eq: [p.a, p.op, p.by, '=', p.answer] },
      picture: { kind: 'placevalue', number: p.a, op: p.op, by: p.by, cols: Math.max(digits(p.a), digits(p.op === '×' ? p.answer : p.a)) },
    };
  }

  MG.templates['g5.tens'] = { version: VERSION, tiers: 3, generate };
})();
