// templates/g5_decimals.js: Grade 5, "Decimals" (Dimensions Math 5B
// chapters 9 and 10). Place value to thousandths, rounding, and the four
// operations. The method for working out: write the decimals as a number of
// tenths, hundredths or thousandths, work with those whole numbers, then
// write the answer back as a decimal:
//   4.75 + 2.6 → 475 + 260 hundredths = 735 hundredths = 7.35
//   2.35 × 4   → 235 hundredths × 4 = 940 hundredths = 9.4
//
// Tiers: 1 the value of a digit (the 7 in 3.472 is 7 hundredths, 0.07) and
//          rounding (to a whole number, 1 or 2 decimal places)
//        2 adding and subtracting decimals (4.75 + 2.6, 5 − 1.36)
//        3 multiplying and dividing by a 1-digit number (2.35 × 4, 7.2 ÷ 4)
//          and by 10, 100 or 1000 (3.47 × 100, 52.6 ÷ 1000)
//
// Every number is made from a whole count of thousandths or hundredths and
// divided once (dec), so the numbers are exact: 735 / 100 is 7.35.

(() => {
  const { MINUS, randInt, pick, shuffle } = MG.tpl;
  const VERSION = 1;
  const P10 = [1, 10, 100, 1000];
  const PLACE = ['ones', 'tenths', 'hundredths', 'thousandths'];
  const PLACE1 = ['one', 'tenth', 'hundredth', 'thousandth'];
  const dec = (count, dp) => count / P10[dp];
  const dpOf = (x) => (String(x).split('.')[1] || '').length;
  const placeWord = (dp, n) => (n === 1 ? PLACE1[dp] : PLACE[dp]);
  const len = (x) => Math.max(3, String(x).length + 1);
  const num = (id, prompt, eq, answer, nudge, work = null) => ({
    id, kind: 'number', prompt, eq, answer, nudge, maxDigits: len(answer), work,
    ...(Number.isInteger(answer) ? {} : { decimal: true }),
  });
  // The answer step and the solve step can always take a decimal point.
  const decNum = (...a) => ({ ...num(...a), decimal: true });
  const roundWord = (k) => (k === 0 ? 'the nearest whole number' : `${k} decimal ${k === 1 ? 'place' : 'places'}`);

  // A place-value chart picture for these numbers.
  function chart(rows, result) {
    const whole = Math.max(1, ...rows.map((r) => String(Math.floor(r.n)).length));
    const dp = Math.max(1, ...rows.map((r) => dpOf(r.n)));
    return { kind: 'decimal', rows, result, whole, dp };
  }

  // Tier 1: the value of a digit, like the 7 in 3.472.
  function digitValue(rng) {
    for (;;) {
      const dp = randInt(2, 3, rng);
      const count = randInt(1, 99, rng) * P10[dp] + randInt(1, P10[dp] - 1, rng);
      const n = dec(count, dp);
      const s = String(n);
      if (dpOf(n) !== dp) continue; // no trailing 0
      const k = randInt(1, dp, rng); // the place asked about
      const d = Number(s.split('.')[1][k - 1]);
      if (d === 0 || s.split('').filter((c) => c === String(d)).length !== 1) continue; // the digit appears once
      const value = dec(d, k);
      const places = PLACE.slice(0, dp + 1);
      return {
        form: 'digitValue', n, answer: value,
        text: `Look at the digit ${d} in ${n}.`,
        question: `What is the value of the digit ${d}?`,
        steps: [
          {
            id: 'dec_place',
            kind: 'choice',
            prompt: `Which place is the digit ${d} in? The decimal places come after the decimal point.`,
            options: places.map((p) => ({ id: p, label: p[0].toUpperCase() + p.slice(1) })),
            correct: PLACE[k],
            nudge: 'After the decimal point come the tenths, then the hundredths, then the thousandths.',
            work: null,
          },
          decNum('dec_value', `${d} ${placeWord(k, d)} written as a decimal:`, [d, placeWord(k, d), '=', '□'], value,
            `1 ${PLACE1[k]} is ${dec(1, k)}. Put ${d} in the ${PLACE[k]} place, with zeros before it.`),
        ],
        solve: decNum('solve', `What is the value of the digit ${d} in ${n}?`, [d, '→', '□'], value, `Find the place of the ${d} first.`),
        final: [d, placeWord(k, d), '=', value],
        picture: chart([{ n, mark: k }], null),
      };
    }
  }

  // Tier 1: round 3.476 to 2 decimal places.
  function round(rng) {
    for (;;) {
      const k = randInt(0, 2, rng); // round to k decimal places
      const dp = k + 1;
      const count = randInt(1, 99, rng) * P10[dp] + randInt(1, P10[dp] - 1, rng);
      const next = count % 10;
      if (next === 0) continue;
      const n = dec(count, dp);
      const lowC = Math.floor(count / 10);
      const low = dec(lowC, k);
      const high = dec(lowC + 1, k);
      const up = next >= 5;
      const answer = up ? high : low;
      const unit = dec(1, k);
      return {
        form: 'round', n, k, answer,
        text: `Round ${n} to ${roundWord(k)}.`,
        question: `What is ${n} rounded?`,
        steps: [
          decNum('round_between', `${n} is between ${low} and what number? Add 1 ${PLACE1[k]}.`,
            [low, '+', unit, '=', '□'], high, `Add 1 to the ${PLACE[k]} digit of ${low}.`),
          num('next_digit', `Look at the digit just after the ${PLACE[k]} place. What is it?`, [n, '→', '□'], next,
            `It is the last digit of ${n}.`),
          {
            id: 'round_way',
            kind: 'choice',
            prompt: `The digit is ${next}. Do you round up or down?`,
            options: [{ id: 'up', label: `Up to ${high}` }, { id: 'down', label: `Down to ${low}` }],
            correct: up ? 'up' : 'down',
            nudge: '5 or more: round up. Less than 5: round down.',
            work: null,
          },
          decNum('rounded', `Write ${n} rounded.`, [n, '≈', '□'], answer, `${n} is closer to ${answer}.`),
        ],
        solve: decNum('solve', `Round ${n} to ${roundWord(k)}.`, [n, '≈', '□'], answer, '5 or more: round up. Less than 5: round down.'),
        final: [n, '≈', answer],
        picture: chart([{ n }], '≈'),
      };
    }
  }

  // "Write 2.6 in hundredths": 260.
  const inParts = (id, x, D) => num(id, `Write ${x} as a number of ${PLACE[D]}.`, [x, '=', '□', PLACE[D]], Math.round(x * P10[D]),
    dpOf(x) < D ? `${x} is the same as ${x.toFixed(D)}. Leave out the decimal point.` : `Leave out the decimal point in ${x}.`);
  const backTo = (count, D) => decNum('back_to_decimal', `Write ${count} ${PLACE[D]} as a decimal.`, [count, PLACE[D], '=', '□'], dec(count, D),
    `${D === 1 ? 'Tenths: 1 digit' : D === 2 ? 'Hundredths: 2 digits' : 'Thousandths: 3 digits'} after the decimal point.`);

  // Tier 2: add or subtract two decimals (or a whole number take away a decimal).
  function addSub(rng) {
    for (;;) {
      const plus = rng() < 0.5;
      const wholeFirst = !plus && rng() < 0.3;
      const dpA = wholeFirst ? 0 : randInt(1, 2, rng);
      const dpB = randInt(1, 2, rng);
      const D = Math.max(dpA, dpB);
      const aC = wholeFirst ? randInt(2, 20, rng) : randInt(11, 999, rng);
      const bC = randInt(11, 999, rng);
      const a = dec(aC, dpA); const b = dec(bC, dpB);
      if (dpOf(a) !== dpA || dpOf(b) !== dpB) continue; // no trailing 0
      if (dpA === dpB && rng() < 0.5) continue; // more often different places, so lining up matters
      const A = aC * P10[D - dpA]; const B = bC * P10[D - dpB];
      if (!plus && A <= B) continue;
      const R = plus ? A + B : A - B;
      const answer = dec(R, D);
      const op = plus ? '+' : MINUS;
      return {
        form: plus ? 'add' : 'sub', n: a, m: b, answer,
        text: `Work out ${a} ${op} ${b}.`,
        question: plus ? 'What is the sum?' : 'What is the difference?',
        steps: [
          inParts('parts_a', a, D),
          inParts('parts_b', b, D),
          num('whole_calc', `Now ${plus ? 'add' : 'subtract'} the ${PLACE[D]}, with no decimal points.`, [A, op, B, '=', '□'], R,
            plus ? `Add the ones digits first, then the tens, then the hundreds.` : `Subtract the ones digits first; regroup if you need to.`),
          backTo(R, D),
        ],
        solve: decNum('solve', `Work out ${a} ${op} ${b}.`, [a, op, b, '=', '□'], answer, 'Line up the decimal points first.'),
        final: [a, op, b, '=', answer],
        picture: chart([{ n: a }, { n: b, op }], '='),
      };
    }
  }

  // Tier 3: multiply or divide a decimal by a 1-digit number.
  function mulDivSmall(rng) {
    for (;;) {
      const m = randInt(2, 9, rng);
      const D = randInt(1, 2, rng);
      const qC = randInt(D === 1 ? 11 : 101, D === 1 ? 99 : 999, rng);
      if (qC % 10 === 0) continue;
      const q = dec(qC, D);
      if (rng() < 0.5) {
        const R = qC * m;
        const answer = dec(R, D);
        return {
          form: 'mulSmall', n: q, m, answer,
          text: `Work out ${q} × ${m}.`,
          question: 'What is the product?',
          steps: [
            inParts('parts_a', q, D),
            num('whole_calc', `Multiply the ${PLACE[D]} by ${m}, with no decimal point.`, [qC, '×', m, '=', '□'], R, `Multiply the ones digit first, then the tens, then the hundreds.`),
            backTo(R, D),
          ],
          solve: decNum('solve', `Work out ${q} × ${m}.`, [q, '×', m, '=', '□'], answer, 'Multiply as if there were no decimal point, then put it back.'),
          final: [q, '×', m, '=', answer],
          picture: chart([{ n: q }, { n: m, op: '×' }], '='),
        };
      }
      // Division: the answer is q, the number divided is q × m.
      const aC = qC * m;
      const a = dec(aC, D);
      return {
        form: 'divSmall', n: a, m, answer: q,
        text: `Work out ${a} ÷ ${m}.`,
        question: 'What is the quotient?',
        steps: [
          inParts('parts_a', a, D),
          num('whole_calc', `Divide the ${PLACE[D]} by ${m}, with no decimal point.`, [aC, '÷', m, '=', '□'], qC, `How many ${m}s make ${aC}? Use the times table for ${m}.`),
          backTo(qC, D),
        ],
        solve: decNum('solve', `Work out ${a} ÷ ${m}.`, [a, '÷', m, '=', '□'], q, `Divide as if there were no decimal point, then put it back.`),
        final: [a, '÷', m, '=', q],
        picture: chart([{ n: a }, { n: m, op: '÷' }], '='),
      };
    }
  }

  // Tier 3: multiply or divide by 10, 100 or 1000: the digits move.
  function shiftStep(k, left, rng) {
    const opt = (n, l) => ({ id: `${l ? 'L' : 'R'}${n}`, label: `${n} ${n === 1 ? 'place' : 'places'} to the ${l ? 'left' : 'right'}` });
    const options = [opt(k, left), opt(k, !left), opt(k === 3 ? 2 : k + 1, left)];
    return {
      id: 'shift',
      kind: 'choice',
      prompt: left ? 'When you multiply, which way do the digits move?' : 'When you divide, which way do the digits move?',
      options: shuffle(options, rng),
      correct: options[0].id,
      nudge: left
        ? 'Multiplying makes the number bigger, so the digits move to the left: one place for each zero.'
        : 'Dividing makes the number smaller, so the digits move to the right: one place for each zero.',
      work: null,
    };
  }

  function byTens(rng) {
    for (;;) {
      const k = randInt(1, 3, rng);
      const by = P10[k];
      const dp = randInt(1, 2, rng);
      const aC = randInt(11, 9999, rng);
      if (aC % 10 === 0) continue;
      const a = dec(aC, dp);
      if (a >= 100) continue;
      const mul = rng() < 0.5;
      if (!mul && dp + k > 3) continue; // answers stay within thousandths
      // × moves the point k places right; ÷ moves it k places left.
      const answer = mul ? dec(aC * P10[Math.max(0, k - dp)], Math.max(0, dp - k)) : dec(aC, dp + k);
      const op = mul ? '×' : '÷';
      const pad = !mul ? `${a} ÷ ${by}: put zeros in front if you run out of digits.` : (k > dp ? `${a} × ${by}: put zeros after it if you run out of digits.` : `Move the decimal point ${k} ${k === 1 ? 'place' : 'places'} to the right.`);
      return {
        form: mul ? 'mul10' : 'div10', n: a, m: by, answer,
        text: `Work out ${a} ${op} ${by}.`,
        question: mul ? 'What is the product?' : 'What is the quotient?',
        steps: [
          shiftStep(k, mul, rng),
          decNum('dec_result', `Move each digit of ${a} ${k} ${k === 1 ? 'place' : 'places'} to the ${mul ? 'left' : 'right'}.`, [a, op, by, '=', '□'], answer, pad),
        ],
        solve: decNum('solve', `Work out ${a} ${op} ${by}.`, [a, op, by, '=', '□'], answer, `${mul ? 'Multiplying' : 'Dividing'} by ${by}: the digits move ${k} ${k === 1 ? 'place' : 'places'}.`),
        final: [a, op, by, '=', answer],
        picture: chart([{ n: a }, { n: by, op }], '='),
      };
    }
  }

  const TIER = {
    1: [digitValue, round, round],
    2: [addSub],
    3: [mulDivSmall, byTens, mulDivSmall],
  };

  function generate(tier, rng = Math.random) {
    const p = pick(TIER[tier], rng)(rng);
    return {
      skill: 'g5.decimals',
      tier,
      version: VERSION,
      prompt: { kind: 'story', text: p.text, question: p.question },
      speak: `${p.text} ${p.question}`,
      data: { form: p.form, n: p.n, m: p.m, k: p.k, answer: p.answer },
      steps: p.steps,
      solve: p.solve,
      final: { eq: p.final },
      picture: p.picture,
    };
  }

  MG.templates['g5.decimals'] = { version: VERSION, tiers: 3, generate };
})();
