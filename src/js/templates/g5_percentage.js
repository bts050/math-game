// templates/g5_percentage.js: Grade 5, "Percentage" (Dimensions Math 5B
// chapter 15). Percent means "out of 100". The method: write the amount as
// hundredths to get a percentage; to find a percentage of something, find
// 10% (or 1%) first, then as many of those as you need:
//   3/5 → 100 ÷ 5 = 20, 3 × 20 = 60 hundredths = 60%
//   30% of 240 → 10% is 240 ÷ 10 = 24, 30% is 3 × 24 = 72
//   $80 with 25% off → 25% is $20, $80 − $20 = $60
//
// Tiers: 1 a fraction or a decimal as a percentage (3/5 → 60%, 0.45 → 45%)
//        2 a percentage of an amount (30% of 240, 7% of 300), and an amount
//          as a percentage of another (12 of 25 children → 48%)
//        3 discounts (25% off $80), and back to the whole (after 20% off a
//          shirt costs $40: what was it before?)

(() => {
  const { MINUS, randInt, pick, shuffle, gcd } = MG.tpl;
  const VERSION = 1;
  const DIGITS = 4;
  const num = (id, prompt, eq, answer, nudge, work = null) => ({ id, kind: 'number', prompt, eq, answer, nudge, maxDigits: DIGITS, work });

  // A percent bar: p% shaded, the rest blank, the whole labelled.
  const pbar = (p, whole, partLabel, restLabel) => ({
    kind: 'bars',
    model: {
      rows: [{ name: '', segments: [{ w: p, label: partLabel, shade: true }, ...(p < 100 ? [{ w: 100 - p, label: restLabel, kind: 'blank' }] : [])] }],
      total: whole === null ? null : { label: whole },
    },
  });

  // Fractions whose denominator goes into 100. New ones go at the end.
  const DENS = [2, 4, 5, 10, 20, 25, 50];
  const PEOPLE = [['children', 'wear glasses'], ['students', 'walk to school'], ['players', 'scored a goal'], ['seeds', 'grew into plants'], ['visitors', 'came by bus']];
  const ITEMS = [['bag', '👜'], ['shirt', '👕'], ['bike', '🚲'], ['lamp', '💡'], ['watch', '⌚'], ['pair of shoes', '👟'], ['game', '🎲']];

  // Tier 1: a fraction as a percentage.
  function fracToPct(rng) {
    for (;;) {
      const d = pick(DENS, rng);
      const n = randInt(1, d - 1, rng);
      if (gcd(n, d) !== 1) continue;
      const k = 100 / d;
      const p = n * k;
      return {
        form: 'fracToPct', answer: p,
        prompt: { kind: 'equation', eq: [`${n}/${d}`, '=', '?', '%'], question: 'Write the fraction as a percentage.' },
        speak: `Write ${n} over ${d} as a percentage.`,
        steps: [
          num('scale_100', `Percent means out of 100. What do you multiply ${d} by to make 100?`, [d, '×', '□', '=', 100], k, `How many ${d}s make 100? 100 ÷ ${d}.`),
          num('pct_top', `Multiply the top by ${k} too. That gives the hundredths.`, [n, '×', k, '=', '□'], p, `${n} groups of ${k}.`,
            { eq: [`${n}/${d}`, '=', `${p}/100`, '=', p, '%'] }),
        ],
        solve: num('solve', 'Write the fraction as a percentage.', [`${n}/${d}`, '=', '□', '%'], p, 'Make the bottom 100. The top is the percentage.'),
        final: [`${n}/${d}`, '=', `${p}/100`, '=', p, '%'],
        picture: { kind: 'fracbars', items: [[0, n, d]], op: '' },
      };
    }
  }

  // Tier 1: a decimal as a percentage.
  function decToPct(rng) {
    for (;;) {
      const p = randInt(1, 99, rng);
      if (p % 10 === 0 && rng() < 0.6) continue;
      const x = p / 100;
      return {
        form: 'decToPct', answer: p,
        prompt: { kind: 'equation', eq: [x, '=', '?', '%'], question: 'Write the decimal as a percentage.' },
        speak: `Write ${x} as a percentage.`,
        steps: [
          num('to_hundredths', `Percent means out of 100. How many hundredths is ${x}?`, [x, '=', '□', 'hundredths'], p,
            p % 10 === 0 ? `${x} is the same as ${x.toFixed(2)}.` : `The digits after the decimal point are the hundredths.`),
          num('pct_result', 'Hundredths are percent. Write it as a percentage.', [p, 'hundredths', '=', '□', '%'], p, `${p} out of 100 is ${p} percent.`),
        ],
        solve: num('solve', 'Write the decimal as a percentage.', [x, '=', '□', '%'], p, 'Count the hundredths.'),
        final: [x, '=', p, '%'],
        picture: pbar(p, null, String(x), ''),
      };
    }
  }

  // "Find 10% (or 1%) first" steps for p% of q.
  function pctOfSteps(p, q, what) {
    const byTen = p % 10 === 0;
    const base = byTen ? 10 : 1;
    const one = byTen ? q / 10 : q / 100;
    const times = p / base;
    const steps = [
      num('base_pct', `Find ${base}% of ${what} first.`, [q, '÷', byTen ? 10 : 100, '=', '□'], one,
        byTen ? `10% is 1 out of every 10. Divide ${q} by 10.` : `1% is 1 out of every 100. Divide ${q} by 100.`, { eq: [base, '%', '→', one] }),
      num('pct_times', `${p}% is ${times} ${times === 1 ? 'lot' : 'lots'} of ${base}%.`, [times, '×', one, '=', '□'], times * one,
        `${base}% is ${one}. Take ${times} of them.`),
    ];
    return times === 1 ? steps.slice(0, 1) : steps;
  }

  // Tier 2: p% of q.
  function pctOf(rng) {
    for (;;) {
      const byTen = rng() < 0.6;
      const p = byTen ? 10 * randInt(1, 9, rng) : randInt(1, 9, rng);
      const q = byTen ? 10 * randInt(2, 60, rng) : 100 * randInt(2, 20, rng);
      const ans = (p * q) / 100;
      if (!Number.isInteger(ans) || p === 10 || p === 1 || q === 100) continue;
      return {
        form: 'pctOf', answer: ans,
        prompt: { kind: 'equation', eq: [p, '%', 'of', q, '=', '?'], question: `Find ${p}% of ${q}.` },
        speak: `What is ${p} percent of ${q}?`,
        steps: pctOfSteps(p, q, q),
        solve: num('solve', `Find ${p}% of ${q}.`, [p, '%', 'of', q, '=', '□'], ans, byTen ? 'Find 10% first.' : 'Find 1% first.'),
        final: [p, '%', 'of', q, '=', ans],
        picture: pbar(p, q, `${p}%`, ''),
      };
    }
  }

  // Tier 2: an amount as a percentage of another.
  function outOf(rng) {
    for (;;) {
      const d = pick([20, 25, 50, 200], rng);
      const n = randInt(1, d - 1, rng);
      const p = (n * 100) / d;
      if (!Number.isInteger(p)) continue;
      const fi = randInt(0, PEOPLE.length - 1, rng);
      const [who, did] = PEOPLE[fi];
      const up = d < 100;
      const k = up ? 100 / d : d / 100;
      const wrong = [`${d}/${n}`, `${n}/${d + n}`, `${d - n}/${d}`].filter((f) => f !== `${n}/${d}`);
      return {
        form: 'outOf', answer: p, frame: `o:${fi}`,
        prompt: { kind: 'story', text: `${n} of the ${d} ${who} ${did}.`, question: `What percentage of the ${who} ${did}?` },
        speak: `${n} of the ${d} ${who} ${did}. What percentage of the ${who} ${did}?`,
        steps: [
          {
            id: 'part_of',
            kind: 'choice',
            prompt: `Write it as a fraction: how many out of how many?`,
            options: shuffle([`${n}/${d}`, ...[...new Set(wrong)].slice(0, 2)], rng).map((f) => ({ id: f.replace('/', '_'), label: f })),
            correct: `${n}_${d}`,
            nudge: `${n} out of all ${d} ${who}.`,
            work: null,
          },
          up
            ? num('scale_100', `Make the bottom 100. What do you multiply ${d} by?`, [d, '×', '□', '=', 100], k, `How many ${d}s make 100?`)
            : num('scale_100', `Make the bottom 100. What do you divide ${d} by?`, [d, '÷', '□', '=', 100], k, `${d} is how many 100s?`),
          up
            ? num('pct_top', `Multiply the top by ${k} too.`, [n, '×', k, '=', '□'], p, `${n} groups of ${k}.`, { eq: [`${n}/${d}`, '=', `${p}/100`, '=', p, '%'] })
            : num('pct_top', `Divide the top by ${k} too.`, [n, '÷', k, '=', '□'], p, `Share ${n} into ${k} equal groups.`, { eq: [`${n}/${d}`, '=', `${p}/100`, '=', p, '%'] }),
        ],
        solve: num('solve', `What percentage of the ${who} ${did}?`, ['□', '%'], p, 'Write a fraction, then make the bottom 100.'),
        final: [`${n}/${d}`, '=', `${p}/100`, '=', p, '%'],
        picture: pbar(p, d, String(n), String(d - n)),
      };
    }
  }

  // Tier 3: a discount, forward (the sale price) or back (the price before).
  function discount(rng) {
    for (;;) {
      const ii = randInt(0, ITEMS.length - 1, rng);
      const [item, emoji] = ITEMS[ii];
      const off = pick([10, 20, 25, 30, 40, 50, 15, 5], rng);
      const price = off % 10 === 0 ? 10 * randInt(3, 40, rng) : 100 * randInt(1, 6, rng);
      const cut = (off * price) / 100;
      if (!Number.isInteger(cut)) continue;
      const sale = price - cut;
      const forward = rng() < 0.55;
      if (forward) {
        const what = `$${price}`;
        const steps = off === 50 || off === 25
          ? [num('pct_times', `${off}% is ${off === 50 ? 'half' : 'a quarter'} of the price. Find ${off}% of $${price}.`, [price, '÷', 100 / off, '=', '□'], cut,
            `${off}% = 1/${100 / off}. Divide by ${100 / off}.`)]
          : pctOfSteps(off, price, what);
        steps.push(num('sale_price', `Take the discount off the price.`, [price, MINUS, cut, '=', '□'], sale, `$${price} take away $${cut}.`));
        return {
          form: 'discount', answer: sale, frame: `d:${ii}`,
          prompt: { kind: 'story', text: `A ${item} costs $${price}. It is on sale at ${off}% off.`, question: 'What is the sale price?' },
          speak: `A ${item} costs ${price} dollars. It is on sale at ${off} percent off. What is the sale price?`,
          steps,
          solve: num('solve', 'What is the sale price?', ['□'], sale, `Find ${off}% of $${price}, then take it off.`),
          final: [price, MINUS, cut, '=', sale],
          picture: pbar(100 - off, `$${price}`, '?', `${off}% off`),
          emoji,
        };
      }
      // Back: the sale price is (100 − off)% of the price before.
      const left = 100 - off;
      if (left % 10 !== 0 && left % 5 !== 0) continue;
      const step = left % 10 === 0 ? 10 : 5;
      const unit = (price * step) / 100;
      if (!Number.isInteger(unit)) continue;
      return {
        form: 'discountBack', answer: price, frame: `b:${ii}`,
        prompt: { kind: 'story', text: `After ${off}% off, a ${item} costs $${sale}.`, question: 'What was the price before the discount?' },
        speak: `After ${off} percent off, a ${item} costs ${sale} dollars. What was the price before the discount?`,
        steps: [
          num('pct_left', `The price before is 100%. What percentage is left after ${off}% off?`, [100, MINUS, off, '=', '□'], left, `100% take away ${off}%.`),
          num('base_pct', `${left}% is $${sale}. Find ${step}%.`, [sale, '÷', left / step, '=', '□'], unit, `${left}% is ${left / step} lots of ${step}%. Share $${sale} into ${left / step}.`,
            { eq: [step, '%', '→', unit] }),
          num('whole_pct', `100% is ${100 / step} lots of ${step}%. Find the price before.`, [100 / step, '×', unit, '=', '□'], price, `${step}% is $${unit}. Take ${100 / step} of them.`),
        ],
        solve: num('solve', 'What was the price before the discount?', ['□'], price, `$${sale} is ${left}% of the price before.`),
        final: [100 / step, '×', unit, '=', price],
        picture: pbar(left, '?', `$${sale}`, `${off}% off`),
        emoji,
      };
    }
  }

  const TIER = {
    1: [fracToPct, decToPct],
    2: [pctOf, outOf],
    3: [discount],
  };

  function generate(tier, rng = Math.random) {
    const p = pick(TIER[tier], rng)(rng);
    return {
      skill: 'g5.percentage',
      tier,
      version: VERSION,
      prompt: p.prompt,
      speak: p.speak,
      data: { form: p.form, frame: p.frame, answer: p.answer },
      steps: p.steps,
      solve: p.solve,
      final: { eq: p.final },
      picture: p.picture,
    };
  }

  MG.templates['g5.percentage'] = { version: VERSION, tiers: 3, generate };
})();
