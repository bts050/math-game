// glossary.js: math words a kid can tap to have explained ("whole", "part",
// "number bond", "related facts").
//
// Any text drawn with MG.glossary.markup() gets each known word as a button
// with a dotted underline. Tapping it opens a card with a picture, a one-line
// meaning and a 🔊 button. The first time a kid meets a word marked `intro`
// in a learn step, the same card opens by itself as "New word!" (play.js
// asks for it; which words a kid has seen is kept per device in meta
// `seen_terms:<kid id>`).
//
// To add a word for a later skill: MG.glossary.add({ id, word, match, def,
// say, intro, picture }). `match` is a regular-expression source for the
// word and its plural; `say` is the meaning as it should be read aloud.
// Term ids are stored (seen_terms), so never rename one once shipped.

MG.glossary = (() => {
  const terms = {};
  let order = []; // longest match first, so "number bond" wins over a shorter word
  let pattern = null;

  function add(term) {
    terms[term.id] = term;
    order = Object.values(terms).sort((a, b) => b.match.length - a.match.length);
    pattern = new RegExp(`\\b(${order.map((t) => t.match).join('|')})\\b`, 'gi');
  }

  const idFor = (text) => {
    const t = order.find((x) => new RegExp(`^(?:${x.match})$`, 'i').test(text));
    return t ? t.id : null;
  };

  // Ids of the known words in `text`, in the order they first appear.
  function termsIn(text) {
    const found = [];
    for (const m of String(text || '').matchAll(pattern)) {
      const id = idFor(m[1]);
      if (id && !found.includes(id)) found.push(id);
    }
    return found;
  }

  // Escaped HTML of `text` with each known word as a tappable button.
  function markup(text) {
    return MG.util.escapeHtml(String(text || '')).replace(pattern, (w) => {
      const id = idFor(w);
      return id ? `<button type="button" class="term" data-term="${id}" aria-label="${w}: what does it mean?">${w}</button>` : w;
    });
  }

  // ---------- pictures: 3 orange and 2 blue counters make 5 ----------

  // hl: 'whole' rings all the counters and the whole; 'part' rings the 3
  // orange counters and their part; labels: write "whole" and "part" beside
  // the bond.
  function bondPicture({ hl = null, labels = false } = {}) {
    const dot = (x, c) => `<circle cx="${x}" cy="32" r="13" class="cnt ${c}"></circle>`;
    const ring = hl === 'whole'
      ? '<rect x="40" y="10" width="220" height="44" rx="22" class="hl"></rect>'
      : hl === 'part' ? '<rect x="40" y="10" width="124" height="44" rx="22" class="hl"></rect>' : '';
    const node = (x, y, v, cls) => `<circle cx="${x}" cy="${y}" r="25" class="node ${cls}"></circle>
      <text x="${x}" y="${y}" dy="0.36em" text-anchor="middle" class="num">${v}</text>`;
    const label = (x, y, t, anchor) => (labels ? `<text x="${x}" y="${y}" dy="0.36em" text-anchor="${anchor}" class="lbl">${t}</text>` : '');
    return `
      <svg class="term-svg" viewBox="0 0 300 212" role="img" aria-label="3 orange and 2 blue make 5. Number bond: whole 5, parts 3 and 2.">
        ${ring}
        ${dot(62, 'o')}${dot(102, 'o')}${dot(142, 'o')}${dot(198, 'b')}${dot(238, 'b')}
        <line x1="150" y1="100" x2="95" y2="176"></line>
        <line x1="150" y1="100" x2="205" y2="176"></line>
        ${node(150, 96, 5, hl === 'whole' ? 'on' : '')}
        ${node(95, 180, 3, `o ${hl === 'part' ? 'on' : ''}`)}
        ${node(205, 180, 2, 'b')}
        ${label(184, 96, 'whole', 'start')}
        ${label(60, 180, 'part', 'end')}
        ${label(240, 180, 'part', 'start')}
      </svg>`;
  }

  add({
    id: 'whole',
    word: 'whole',
    match: 'wholes?',
    intro: true,
    def: 'The whole is all of them put together. 3 and 2 make 5, so 5 is the whole.',
    say: 'The whole is all of them put together. 3 and 2 make 5, so 5 is the whole.',
    picture: () => bondPicture({ hl: 'whole' }),
  });
  add({
    id: 'part',
    word: 'part',
    match: 'parts?',
    intro: true,
    def: 'A part is one piece of the whole. 3 and 2 are the parts of 5.',
    say: 'A part is one piece of the whole. 3 and 2 are the parts of 5.',
    picture: () => bondPicture({ hl: 'part' }),
  });
  add({
    id: 'bond',
    word: 'number bond',
    match: 'number bonds?',
    intro: true,
    def: 'A number bond shows a whole and its two parts. The whole is on top. The parts are below.',
    say: 'A number bond shows a whole and its two parts. The whole is on top. The parts are below.',
    picture: () => bondPicture({ labels: true }),
  });
  add({
    id: 'related',
    word: 'related facts',
    match: 'related facts?',
    intro: true,
    def: 'Related facts use the same three numbers. They come from one number bond.',
    say: 'Related facts use the same three numbers. 3 plus 2 is 5, 2 plus 3 is 5, 5 minus 3 is 2, and 5 minus 2 is 3.',
    picture: () => `${bondPicture()}
      <div class="term-facts"><span>3 + 2 = 5</span><span>2 + 3 = 5</span><span>5 − 3 = 2</span><span>5 − 2 = 3</span></div>`,
  });

  add({
    id: 'equation',
    word: 'equation',
    match: 'equations?',
    intro: true,
    def: 'An equation tells the story with numbers. The two sides of = are worth the same: 3 + 2 = 5.',
    say: 'An equation tells the story with numbers. The two sides of equals are worth the same. 3 plus 2 equals 5.',
    picture: () => `${bondPicture()}
      <div class="term-facts"><span>3 + 2 = 5</span></div>`,
  });

  // Tens and ones: the digits of 34, each with what it stands for.
  add({
    id: 'digit',
    word: 'digit',
    match: 'digits?',
    intro: true,
    def: 'A digit is one of the signs 0 to 9 that we write numbers with. In 34 the tens digit is 3 and the ones digit is 4.',
    say: 'A digit is one of the signs 0 to 9 that we write numbers with. In 34, the tens digit is 3, and the ones digit is 4.',
    picture: () => `
      <svg class="term-svg" viewBox="0 0 300 200" role="img" aria-label="34: the tens digit 3 means 3 tens, the ones digit 4 means 4 ones.">
        <rect x="50" y="20" width="76" height="96" rx="12" class="hl"></rect>
        <rect x="174" y="20" width="76" height="96" rx="12" class="hl"></rect>
        <text x="88" y="68" dy="0.36em" text-anchor="middle" class="num" style="font-size:72px">3</text>
        <text x="212" y="68" dy="0.36em" text-anchor="middle" class="num" style="font-size:72px">4</text>
        <text x="88" y="146" text-anchor="middle" class="lbl">tens digit</text>
        <text x="212" y="146" text-anchor="middle" class="lbl">ones digit</text>
        <text x="88" y="178" text-anchor="middle" class="lbl">3 tens</text>
        <text x="212" y="178" text-anchor="middle" class="lbl">4 ones</text>
      </svg>`,
  });

  // Decimals: the places after the decimal point.
  add({
    id: 'decimal_place',
    word: 'decimal place',
    match: 'decimal places?',
    intro: true,
    def: 'A decimal place is a place after the decimal point: tenths, then hundredths, then thousandths. 3.47 has 2 decimal places.',
    say: 'A decimal place is a place after the decimal point: tenths, then hundredths, then thousandths. 3 point 4 7 has 2 decimal places.',
    picture: () => `
      <svg class="term-svg" viewBox="0 0 300 200" role="img" aria-label="3.47: 4 is in the tenths place, 7 in the hundredths place.">
        <rect x="130" y="20" width="64" height="96" rx="12" class="hl"></rect>
        <rect x="204" y="20" width="64" height="96" rx="12" class="hl"></rect>
        <text x="62" y="68" dy="0.36em" text-anchor="middle" class="num" style="font-size:72px">3</text>
        <text x="106" y="68" dy="0.36em" text-anchor="middle" class="num" style="font-size:72px">.</text>
        <text x="162" y="68" dy="0.36em" text-anchor="middle" class="num" style="font-size:72px">4</text>
        <text x="236" y="68" dy="0.36em" text-anchor="middle" class="num" style="font-size:72px">7</text>
        <text x="62" y="146" text-anchor="middle" class="lbl">ones</text>
        <text x="162" y="146" text-anchor="middle" class="lbl">tenths</text>
        <text x="236" y="146" text-anchor="middle" class="lbl">hundredths</text>
        <text x="199" y="182" text-anchor="middle" class="lbl">2 decimal places</text>
      </svg>`,
  });

  // Ratio: 3 : 5 drawn as units.
  add({
    id: 'ratio',
    word: 'ratio',
    match: 'ratios?',
    intro: true,
    def: 'A ratio compares amounts. 3 : 5 means 3 units of the first for every 5 units of the second.',
    say: 'A ratio compares amounts. 3 to 5 means 3 units of the first for every 5 units of the second.',
    picture: () => MG.bars.svg({ rows: [{ name: 'red', units: 3 }, { name: 'blue', units: 5 }] }, { label: 'Ratio 3 to 5: red has 3 units, blue has 5 units' }),
  });

  // Rate: the amount for each 1 unit.
  add({
    id: 'rate',
    word: 'rate',
    match: 'rates?',
    intro: true,
    def: 'A rate is the amount for each 1 of something else: 12 pages per minute, $3 per kg. 48 pages in 4 minutes is a rate of 12 pages per minute.',
    say: 'A rate is the amount for each 1 of something else: 12 pages per minute, 3 dollars per kilogram. 48 pages in 4 minutes is a rate of 12 pages per minute.',
    picture: () => MG.bars.svg({ rows: [{ name: '4 min', segments: [0, 1, 2, 3].map(() => ({ w: 1, label: 12 })) }], total: { label: 48 } }, { label: '4 minutes, 12 pages each minute, 48 pages in all' }),
  });

  // Percentage: out of 100.
  add({
    id: 'percent',
    word: 'percent',
    match: 'percent(?:age)?s?',
    intro: true,
    def: 'Percent means out of 100. 30% is 30 out of every 100, the same as 30/100 or 0.3.',
    say: 'Percent means out of 100. 30 percent is 30 out of every 100, the same as 30 hundredths, or 0 point 3.',
    picture: () => MG.bars.svg({ rows: [{ name: '', segments: [{ w: 30, label: '30%', shade: true }, { w: 70, label: '70%', kind: 'blank' }] }], total: { label: '100%' } }, { label: 'A bar: 30% shaded, 70% not, 100% in all' }),
  });

  // Grade 5: bar models and units (pictures drawn by bars.js).
  add({
    id: 'bar_model',
    word: 'bar model',
    match: 'bar models?',
    intro: true,
    def: 'A bar model shows the story with bars. A longer bar means more. A bracket shows a total.',
    say: 'A bar model shows the story with bars. A longer bar means more. A bracket shows a total.',
    picture: () => MG.bars.svg({ rows: [{ name: 'Ali', units: 3 }, { name: 'Ben', units: 1 }], total: { label: 96 } },
      { label: 'Ali has 3 units, Ben has 1 unit, 96 altogether' }),
  });
  add({
    id: 'unit',
    word: 'unit',
    match: 'units?',
    intro: true,
    def: 'A unit is one equal piece of a bar. Every unit is worth the same amount. Find 1 unit, then you can find any number of units.',
    say: 'A unit is one equal piece of a bar. Every unit is worth the same amount. Find 1 unit, then you can find any number of units.',
    picture: () => MG.bars.svg({ rows: [{ name: '', segments: [{ w: 1, label: '1 unit', shade: true }, { w: 1 }, { w: 1 }] }] },
      { label: 'A bar of 3 equal units, one of them marked' }),
  });
  add({
    id: 'rest',
    word: 'the rest',
    match: 'the rest',
    intro: true,
    def: 'The rest is what is left after a part is taken. A fraction of the rest is a fraction of what is left, not of the whole bar.',
    say: 'The rest is what is left after a part is taken. A fraction of the rest is a fraction of what is left, not of the whole bar.',
    picture: () => MG.bars.svg({ rows: [{ name: '', segments: [{ w: 1, label: 'taken', shade: true }, { w: 3, label: 'the rest', kind: 'blank' }] }] },
      { label: 'A bar: one unit taken, the other three units are the rest' }),
  });

  // ---------- long division: 854 ÷ 18 = 47 R 8, with one part ringed ----------
  function ldPicture(hl) {
    const x0 = 120; // left edge of the dividend; columns are 30 wide
    const col = (c) => x0 + 15 + c * 30;
    const t = (c, y, v, cls = '') => `<text x="${col(c)}" y="${y}" text-anchor="middle" class="num ${cls}">${v}</text>`;
    const ring = { divisor: [52, 58, 60, 36], quotient: [col(1) - 17, 8, 64, 36], remainder: [col(2) - 17, 208, 34, 36] }[hl];
    return `
      <svg class="term-svg" viewBox="0 0 300 250" role="img" aria-label="854 divided by 18 is 47, remainder 8">
        <rect x="${ring[0]}" y="${ring[1]}" width="${ring[2]}" height="${ring[3]}" rx="10" class="hl"></rect>
        ${t(1, 34, 4)}${t(2, 34, 7)}
        <text x="104" y="84" text-anchor="end" class="num">18</text>
        <path d="M${x0} 52 q10 20 0 40 M${x0} 52 H${x0 + 92}"></path>
        ${t(0, 84, 8)}${t(1, 84, 5)}${t(2, 84, 4)}
        <text x="${col(0) - 22}" y="114" text-anchor="middle" class="num">−</text>${t(0, 114, 7)}${t(1, 114, 2)}
        <line x1="${x0}" y1="122" x2="${x0 + 62}" y2="122"></line>
        ${t(0, 148, 1)}${t(1, 148, 3)}${t(2, 148, 4)}
        <text x="${col(0) - 22}" y="178" text-anchor="middle" class="num">−</text>${t(0, 178, 1)}${t(1, 178, 2)}${t(2, 178, 6)}
        <line x1="${x0}" y1="186" x2="${x0 + 92}" y2="186"></line>
        ${t(2, 234, 8)}
      </svg>`;
  }
  add({
    id: 'divisor',
    word: 'divisor',
    match: 'divisors?',
    intro: true,
    def: 'The divisor is the number you divide by. In 854 ÷ 18, the divisor is 18.',
    say: 'The divisor is the number you divide by. In 854 divided by 18, the divisor is 18.',
    picture: () => ldPicture('divisor'),
  });
  add({
    id: 'quotient',
    word: 'quotient',
    match: 'quotients?',
    intro: true,
    def: 'The quotient is the answer to a division. It is written on top. 854 ÷ 18 = 47 R 8, so the quotient is 47.',
    say: 'The quotient is the answer to a division. It is written on top. 854 divided by 18 is 47, remainder 8, so the quotient is 47.',
    picture: () => ldPicture('quotient'),
  });
  add({
    id: 'remainder',
    word: 'remainder',
    match: 'remainders?',
    intro: true,
    def: 'The remainder is what is left over at the end. It is always less than the divisor. 854 ÷ 18 = 47 R 8: the remainder is 8.',
    say: 'The remainder is what is left over at the end. It is always less than the divisor. 854 divided by 18 is 47, remainder 8, so the remainder is 8.',
    picture: () => ldPicture('remainder'),
  });

  // ---------- fractions: bars cut into equal parts ----------
  // rows: [{ n, d, label }]; ring: which part of the label to ring ('n' or 'd').
  function fracPicture(rows, aria) {
    const W = 240;
    const body = rows.map((r, j) => {
      const y = 10 + j * 56;
      const cells = Array.from({ length: r.d }, (_, i) => `<rect x="${20 + (i * W) / r.d}" y="${y}" width="${W / r.d}" height="34" style="fill:${i < r.n ? '#fb8c00' : '#fff'};stroke:#37474f;stroke-width:1.5"></rect>`).join('');
      return cells + (r.label ? `<text x="${W + 34}" y="${y + 26}" class="num" style="font-size:22px">${r.label}</text>` : '');
    }).join('');
    return `<svg class="term-svg" viewBox="0 0 330 ${rows.length * 56 + 14}" role="img" aria-label="${aria}">${body}</svg>`;
  }
  add({
    id: 'numerator',
    word: 'numerator',
    match: 'numerators?',
    intro: true,
    def: 'The numerator is the top number of a fraction. It tells how many parts you have. In 3/4 the numerator is 3.',
    say: 'The numerator is the top number of a fraction. It tells how many parts you have. In 3 fourths the numerator is 3.',
    picture: () => fracPicture([{ n: 3, d: 4, label: '3/4' }], 'A bar cut into 4 equal parts with 3 shaded'),
  });
  add({
    id: 'denominator',
    word: 'denominator',
    match: 'denominators?',
    intro: true,
    def: 'The denominator is the bottom number of a fraction. It tells how many equal parts the whole is cut into. In 3/4 the denominator is 4. A common denominator is one both fractions can use.',
    say: 'The denominator is the bottom number of a fraction. It tells how many equal parts the whole is cut into. In 3 fourths the denominator is 4. A common denominator is one both fractions can use.',
    picture: () => fracPicture([{ n: 3, d: 4, label: '3/4' }, { n: 9, d: 12, label: '9/12' }], '3 fourths and 9 twelfths are the same amount'),
  });
  add({
    id: 'mixed_number',
    word: 'mixed number',
    match: 'mixed numbers?',
    intro: true,
    def: 'A mixed number is a whole number and a fraction together. 2 1/4 is 2 wholes and 1/4 more.',
    say: 'A mixed number is a whole number and a fraction together. 2 and 1 fourth is 2 wholes and 1 fourth more.',
    picture: () => fracPicture([{ n: 4, d: 4 }, { n: 4, d: 4 }, { n: 1, d: 4, label: '2 1/4' }], '2 whole bars and a quarter of a bar'),
  });
  add({
    id: 'simplest_form',
    word: 'simplest form',
    match: 'simplest form',
    intro: true,
    def: 'A fraction is in simplest form when no number but 1 goes into both the top and the bottom. 6/8 in simplest form is 3/4.',
    say: 'A fraction is in simplest form when no number but 1 goes into both the top and the bottom. 6 eighths in simplest form is 3 fourths.',
    picture: () => fracPicture([{ n: 6, d: 8, label: '6/8' }, { n: 3, d: 4, label: '3/4' }], '6 eighths and 3 fourths are the same amount'),
  });

  // ---------- the card (browser only) ----------

  let openNow = false;
  const isOpen = () => openNow;

  // Opens the card for term `id`. intro: "New word!" heading. speakNow: read
  // it aloud at once (queued after anything already being read). Resolves
  // when the card closes.
  function show(id, { intro = false, speakNow = false } = {}) {
    const t = terms[id];
    if (!t) return Promise.resolve();
    const esc = MG.util.escapeHtml;
    const word = t.word.charAt(0).toUpperCase() + t.word.slice(1);
    return new Promise((resolve) => {
      const el = document.querySelector('#modal');
      el.innerHTML = `
        <div class="box term-card" role="dialog" aria-modal="true" aria-labelledby="term-title">
          ${intro ? '<div class="term-new">New word!</div>' : ''}
          <h2 id="term-title">${esc(word)}</h2>
          <div class="term-pic">${t.picture()}</div>
          <p class="term-def">${esc(t.def)}</p>
          <div class="actions">
            <button class="btn secondary" data-say>🔊 Hear it</button>
            <button class="btn" data-close>Got it</button>
          </div>
        </div>`;
      el.hidden = false;
      openNow = true;
      const done = () => {
        el.hidden = true;
        el.innerHTML = '';
        el.onclick = null;
        openNow = false;
        document.removeEventListener('keydown', onKey, true);
        resolve();
      };
      const onKey = (e) => {
        if (e.key === 'Escape' || e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); done(); }
      };
      document.addEventListener('keydown', onKey, true);
      el.onclick = (e) => {
        if (e.target.closest('[data-say]')) MG.ui.speak(t.say);
        else if (e.target.closest('[data-close]') || e.target === el) done();
      };
      el.querySelector('[data-close]').focus();
      if (speakNow) MG.ui.speak(t.say, { queue: true });
    });
  }

  return { terms, add, termsIn, markup, show, isOpen };
})();
