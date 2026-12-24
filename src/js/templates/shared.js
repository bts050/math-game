// templates/shared.js: the problem format every skill template produces, and
// helpers the templates share. Templates are pure functions (no screen code),
// so test/templates.test.js can generate thousands of problems in Node.
//
// A problem is plain data (it is stored with each attempt, so a problem can be
// replayed later):
//   { skill, tier, version,
//     prompt: { kind: 'story', text, question } | { kind: 'equation', eq, question },
//     speak:  text for read-aloud,
//     data:   the numbers that made it,
//     steps:  process-mode steps, in order (see step kinds below),
//     solve:  the one step solve mode asks (a 'number' or 'choice' step),
//     final:  { eq } the finished equation shown at the end,
//     picture: what the question screen draws before learn mode starts
//              (see pictures.js for the kinds) }
//
// An equation (`eq`) is a list of tokens: numbers, operator strings ('+', '−',
// '=', '○'), '□' (an empty box the kid fills) or '?' (the unknown, shown as a box
// with a question mark).
//
// Step kinds (every step has id, kind, prompt, nudge, and `work`: what is added
// to the work area once the step is right):
//   choice  options: [{ id, label?, sub?, bond? }], correct: option id
//           (sub: a small word under the label, like 'add' under +)
//   tiles   eq with '□' slots, tiles: numbers to tap, answer: numbers for the
//           slots in order, anyOrder: true when the order may be swapped (+)
//   number  eq with one '□' the keypad fills, answer: number
//           (maxDigits: longest answer the keypad takes, default 3)
//   bars    build a bar model: rows [{ name, units, extras, extraLabel, extraW }]
//           are the target, extras: true when extra-piece buttons show,
//           maxUnits, model: the finished model (bars.js format) shown in the
//           work area and as the copy-this picture
//
// A bond is { whole, parts: [a, b] }, each a number, '?' or '□'.

MG.templates = MG.templates || {};

MG.tpl = (() => {
  const { randInt, pick, shuffle } = MG.util;
  const MINUS = '−'; // the real minus sign, not a hyphen

  // The + and − buttons, each with its word underneath.
  const signOptions = () => [
    { id: '+', label: '+', sub: 'add', big: true },
    { id: MINUS, label: MINUS, sub: 'subtract', big: true },
  ];

  const signChoice = (correct, nudge, opts = {}) => ({
    id: 'sign',
    kind: 'choice',
    prompt: opts.prompt || 'Do you add or subtract?',
    options: signOptions(),
    correct,
    nudge,
    work: opts.work || null,
  });

  // First names used in every story. Names that look or sound alike are
  // never put in the same problem (LOOKALIKE groups). Stories never use
  // he/she/his/her, so any name fits any story.
  const NAMES = [
    'Maddy', 'Grace', 'Gracie', 'Bella', 'Edith', 'Bernadette', 'Clare', 'Nina',
    'Gemma', 'Catherine', 'Mae', 'Ellie', 'Molly', 'Brogan', 'Clement', 'Ben',
    'James', 'Keaton', 'Christopher', 'Theo', 'Joseph', 'Harrison', 'Sam', 'Luke',
    'Sonny', 'Charlie', 'Eli', 'Kolby', 'Benedict', 'Paulie', 'Annalise', 'Gwen',
    'Felicity', 'AnneMarie', 'Hazel', 'Hope', 'Juliana', 'Marie', 'Margaret',
  ];
  const LOOKALIKE = [
    ['Grace', 'Gracie'], ['Ben', 'Benedict'], ['Eli', 'Ellie'],
    ['Marie', 'AnneMarie', 'Annalise', 'Margaret'], ['Clare', 'Clement'],
    ['Juliana', 'Annalise'],
  ];
  const alike = (a, b) => a === b || LOOKALIKE.some((g) => g.includes(a) && g.includes(b));

  // n different names for one problem, none alike.
  function names(n, rng) {
    const out = [];
    for (const name of shuffle(NAMES, rng)) {
      if (out.some((o) => alike(o, name))) continue;
      out.push(name);
      if (out.length === n) break;
    }
    return out;
  }

  // A number tile that is not one of `avoid`, near the problem's numbers.
  function distractor(avoid, min, max, rng) {
    for (let i = 0; i < 50; i++) {
      const n = randInt(min, max, rng);
      if (!avoid.includes(n)) return n;
    }
    return max + 1;
  }

  // ---------- fractions ----------
  const gcd = (a, b) => (b ? gcd(b, a % b) : a);
  const lcm = (a, b) => (a / gcd(a, b)) * b;
  // Names of the parts: denWord(12) 'twelfths', denWord(12, 1) 'twelfth'.
  const DEN_WORDS = {
    2: ['half', 'halves'], 3: ['third', 'thirds'], 4: ['fourth', 'fourths'], 5: ['fifth', 'fifths'],
    6: ['sixth', 'sixths'], 7: ['seventh', 'sevenths'], 8: ['eighth', 'eighths'], 9: ['ninth', 'ninths'],
    10: ['tenth', 'tenths'], 12: ['twelfth', 'twelfths'], 14: ['fourteenth', 'fourteenths'],
    15: ['fifteenth', 'fifteenths'], 16: ['sixteenth', 'sixteenths'], 18: ['eighteenth', 'eighteenths'],
    20: ['twentieth', 'twentieths'], 24: ['twenty-fourth', 'twenty-fourths'], 25: ['twenty-fifth', 'twenty-fifths'],
    30: ['thirtieth', 'thirtieths'], 36: ['thirty-sixth', 'thirty-sixths'], 40: ['fortieth', 'fortieths'],
  };
  const denWord = (d, n = 2) => (DEN_WORDS[d] ? DEN_WORDS[d][n === 1 ? 0 : 1] : `over ${d}`);
  // A mixed number as written in problems: '2 3/4' (or '3/4' with no whole, or '2').
  const mixed = (w, n, d) => (n === 0 ? String(w) : w ? `${w} ${n}/${d}` : `${n}/${d}`);
  // Text with fractions read aloud: '2 3/4' as '2 and 3 fourths', '5/9' as '5 ninths'.
  const sayFractions = (s) => String(s)
    .replace(/(\d+) (\d+)\/(\d+)/g, (m, w, n, d) => `${w} and ${n} ${denWord(+d, +n)}`)
    .replace(/(\d+)\/(\d+)/g, (m, n, d) => `${n} ${denWord(+d, +n)}`);

  return { MINUS, NAMES, alike, names, randInt, pick, shuffle, signChoice, signOptions, distractor, gcd, lcm, DEN_WORDS, denWord, mixed, sayFractions };
})();
