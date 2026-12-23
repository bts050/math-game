// templates/g1_compare.js: Grade 1, "Comparing with bars" (Dimensions Math 1B,
// comparing numbers with bar models, then within 100).
// Two people have some things. The kid says who has more, picks the bar model
// that fits (the longer bar is the one with more, the ? is the part that sticks
// out or the bar that is missing), chooses + or −, fills the equation and works
// it out. This targets two mistakes: adding the two numbers when the question
// asks "how many more", and reading "fewer" as "more".
//
// Kinds of problem:
//   diffMore   n has a, m has b. How many more does n have than m?   a − b
//   diffFewer  n has a, m has b. How many fewer does m have than n?  a − b
//   findBig    m has b. n has d more than m. How many does n have?   b + d
//   findSmall  n has a. m has d fewer than n. How many does m have?  a − d
// In every kind, n has more than m.
//
// Tiers: 1 how many more / fewer, within 20
//        2 find the bigger or smaller number from "more than" / "fewer than", within 20
//        3 all kinds, within 100

(() => {
  const { MINUS, randInt, pick, shuffle, signChoice, distractor } = MG.tpl;
  const VERSION = 1;

  // did: what the story says ("has", "picked"), do: the same word in a question
  // ("have", "pick"), aux: the question word ("does", "did").
  // New frames go at the end (frame ids are list positions).
  const FRAMES = [
    { e: '🐚', thing: 'shells', did: 'has', do: 'have', aux: 'does' },
    { e: '⭐', thing: 'stickers', did: 'has', do: 'have', aux: 'does' },
    { e: 'shape:marble:blue', thing: 'marbles', did: 'has', do: 'have', aux: 'does' },
    { e: '🍎', thing: 'apples', did: 'picked', do: 'pick', aux: 'did' },
    { e: '📚', thing: 'books', did: 'read', do: 'read', aux: 'did' },
    { e: '🍪', thing: 'cookies', did: 'baked', do: 'bake', aux: 'did' },
    { e: '🐟', thing: 'fish', did: 'caught', do: 'catch', aux: 'did' },
    { e: '🖍️', thing: 'crayons', did: 'has', do: 'have', aux: 'does' },
    { e: '🚗', thing: 'toy cars', did: 'has', do: 'have', aux: 'does' },
    { e: '🌼', thing: 'flowers', did: 'picked', do: 'pick', aux: 'did' },
    { e: '🪁', thing: 'kites', did: 'made', do: 'make', aux: 'did' },
    { e: '🥕', thing: 'carrots', did: 'grew', do: 'grow', aux: 'did' },
  ];

  const TYPES_BY_TIER = {
    1: ['diffMore', 'diffFewer'],
    2: ['findBig', 'findSmall', 'findBig', 'findSmall', 'diffMore', 'diffFewer'],
    3: ['diffMore', 'diffFewer', 'findBig', 'findSmall'],
  };

  // The bar model: the one with more on top (the bracket sits over the top bar).
  // label: what each bar and the bracket say (a number or '?').
  const barsModel = (topName, topW, topLabel, lowName, lowW, lowLabel, diffLabel) => ({
    rows: [
      { name: topName, segments: [{ w: topW, kind: 'unit', label: topLabel }] },
      { name: lowName, segments: [{ w: lowW, kind: 'unit', label: lowLabel }] },
    ],
    diff: { label: diffLabel, from: lowW, to: topW },
  });

  function generate(tier, rng = Math.random) {
    const type = pick(TYPES_BY_TIER[tier], rng);
    const frameId = randInt(0, FRAMES.length - 1, rng);
    const f = FRAMES[frameId];
    const [n, m] = MG.tpl.names(2, rng);

    // a: what n has (more), b: what m has, d: the difference
    const [minBig, maxBig, minSmall, minDiff] = tier === 3 ? [25, 99, 10, 3] : [6, 20, 2, 1];
    // b and d never the same, so the answer is never a number in the story
    let a, b;
    do {
      a = randInt(minBig, maxBig, rng);
      b = randInt(minSmall, a - minDiff, rng);
    } while (a === 2 * b);
    const d = a - b;

    const has = (who, k) => `${who} ${f.did} ${k} ${f.thing}.`;
    let text, question, op, eqAnswer, answer, known, rightBars, wrongBars, pictureRows, diffUnknown = false, diffWord = false;
    switch (type) {
      case 'diffMore':
      case 'diffFewer':
        text = `${has(n, a)} ${has(m, b)}`;
        question = type === 'diffMore'
          ? `How many more ${f.thing} ${f.aux} ${n} ${f.do} than ${m}?`
          : `How many fewer ${f.thing} ${f.aux} ${m} ${f.do} than ${n}?`;
        op = MINUS; eqAnswer = [a, b]; answer = d; known = [a, b];
        rightBars = barsModel(n, a, a, m, b, b, '?');
        // putting the two together instead of comparing
        wrongBars = { rows: rightBars.rows, total: { label: '?' } };
        pictureRows = [{ cap: n, n: a, e: f.e }, { cap: m, n: b, e: f.e }];
        diffUnknown = true;
        diffWord = type === 'diffMore' ? 'more' : 'fewer';
        break;
      case 'findBig':
        text = `${has(m, b)} ${n} ${f.did} ${d} more ${f.thing} than ${m}.`;
        question = `How many ${f.thing} ${f.aux} ${n} ${f.do}?`;
        op = '+'; eqAnswer = [b, d]; answer = a; known = [b, d];
        rightBars = barsModel(n, a, '?', m, b, b, d);
        // n drawn with less: "more" read the wrong way
        wrongBars = barsModel(m, a, b, n, b, '?', d);
        pictureRows = [{ cap: m, n: b, e: f.e }, { cap: `${n}: ${d} more`, n: null, e: f.e }];
        break;
      case 'findSmall':
        text = `${has(n, a)} ${m} ${f.did} ${d} fewer ${f.thing} than ${n}.`;
        question = `How many ${f.thing} ${f.aux} ${m} ${f.do}?`;
        op = MINUS; eqAnswer = [a, d]; answer = b; known = [a, d];
        rightBars = barsModel(n, a, a, m, b, '?', d);
        // m drawn with more: "fewer" read as "more"
        wrongBars = barsModel(m, a, '?', n, b, a, d);
        pictureRows = [{ cap: n, n: a, e: f.e }, { cap: `${m}: ${d} fewer`, n: null, e: f.e }];
        break;
    }

    const whoMore = f.did === 'has' ? `Who has more ${f.thing}?` : `Who ${f.did} more ${f.thing}?`;
    const moreNudge = {
      diffMore: `Compare ${a} and ${b}. Which number is bigger?`,
      diffFewer: `Compare ${a} and ${b}. Which number is bigger?`,
      findBig: `${n} ${f.did} ${d} more than ${m}. So who ${f.did === 'has' ? 'has' : f.did} more?`,
      findSmall: `${m} ${f.did} ${d} fewer than ${n}. So who ${f.did === 'has' ? 'has' : f.did} more?`,
    }[type];
    const modelNudge = diffUnknown
      ? `We are comparing, not putting together. ${n}'s bar is longer, and the ? is the part of it that sticks out past ${m}'s bar.`
      : `${n} ${f.did} more, so ${n}'s bar is the longer one. The part that sticks out is ${d}.`;
    const signPrompt = {
      diffMore: 'How many more is missing. Do you add or subtract to find it?',
      diffFewer: 'How many fewer is missing. Do you add or subtract to find it?',
      findBig: 'The longer bar is missing. Do you add or subtract to find it?',
      findSmall: 'The shorter bar is missing. Do you add or subtract to find it?',
    }[type];
    const signNudge = {
      diffMore: 'To find how many more, take the smaller number away from the bigger one.',
      diffFewer: 'To find how many fewer, take the smaller number away from the bigger one.',
      findBig: 'The longer bar is the shorter bar and the part that sticks out, put together.',
      findSmall: 'The shorter bar is the longer bar with the part that sticks out taken away.',
    }[type];

    const steps = [
      {
        id: 'more',
        kind: 'choice',
        prompt: whoMore,
        options: shuffle([{ id: 'n', label: n }, { id: 'm', label: m }], rng),
        correct: 'n',
        nudge: moreNudge,
        work: null,
      },
      {
        id: 'bar_pick',
        kind: 'choice',
        prompt: 'Which bar model fits the story?',
        options: shuffle([{ id: 'right', bars: rightBars }, { id: 'wrong', bars: wrongBars }], rng),
        correct: 'right',
        nudge: modelNudge,
        work: { bars: rightBars },
      },
      signChoice(op, signNudge, { prompt: signPrompt }),
      {
        id: 'equation',
        kind: 'tiles',
        prompt: 'Now write it as an equation. Tap a number to put it in the glowing box.',
        eq: ['□', op, '□', '=', '?'],
        tiles: shuffle([...known, distractor([...known, answer], Math.max(1, minSmall), maxBig, rng)], rng),
        answer: eqAnswer,
        anyOrder: op === '+',
        nudge: op === '+' ? 'Add the shorter bar and the part that sticks out.' : 'Start with the bigger number. Then take away the other one.',
        work: { eq: [eqAnswer[0], op, eqAnswer[1], '=', '?'] },
      },
      {
        id: 'answer',
        kind: 'number',
        prompt: 'Work it out.',
        eq: [eqAnswer[0], op, eqAnswer[1], '=', '□'],
        answer,
        nudge: op === '+'
          ? `Start at ${Math.max(...eqAnswer)} and count on ${Math.min(...eqAnswer)}.`
          : `Think: ${eqAnswer[1]} and what make ${eqAnswer[0]}?`,
        work: null,
      },
    ];

    return {
      skill: 'g1.comparing_bars',
      tier,
      version: VERSION,
      prompt: { kind: 'story', text, question },
      speak: `${text} ${question}`,
      data: { type, frame: `cmp:${frameId}`, big: a, small: b, diff: d, answer },
      steps,
      solve: { id: 'solve', kind: 'number', prompt: 'What is the answer?', eq: ['□'], answer, nudge: 'Draw two bars in your head. Who has more? Is the ? a bar, or the part that sticks out?' },
      final: { eq: [eqAnswer[0], op, eqAnswer[1], '=', answer] },
      picture: { kind: 'compare', rows: pictureRows.map((r) => ({ cap: r.cap, n: r.n, emoji: r.e })), diff: diffWord },
    };
  }

  MG.templates['g1.comparing_bars'] = { version: VERSION, tiers: 3, generate };
})();
