// pictures.js: the pictures on the question screen, shown before learn mode
// starts, so a kid sees what the story is about first. Templates describe a
// picture as plain data (problem.picture) and this file draws it as HTML.
// Pictures show only what the question says: the unknown is always a "?".
//
// Kinds:
//   groups    { groups: [{ n, emoji, cap }] }  story things in groups; n null is
//             the unknown. Up to 20 are drawn one by one, more as "34 × 🎈".
//   counters  { eq }  an equation with each number drawn as dots in ten frames
//             (numbers up to 20) and the box as "?".
//   cards     { cards: [{ emoji, name, line, ask }], footer: { emoji, text } }
//             one card per person or item, with what the story says about it.

MG.pictures = (() => {
  const esc = (s) => MG.util.fractions(MG.util.escapeHtml(s)); // "5/9" drawn stacked

  function things(n, emoji) {
    if (n > 20) return `<div class="pic-many"><span class="pic-n">${n}</span> × <span class="pic-e">${emoji}</span></div>`;
    const fives = [];
    for (let i = 0; i < n; i += 5) fives.push(`<span class="pic-five">${emoji.repeat(Math.min(5, n - i))}</span>`);
    return `<div class="pic-things" aria-hidden="true">${fives.join('')}</div><div class="pic-count">${n}</div>`;
  }

  function groupsHtml(p) {
    return `<div class="pic groups">${p.groups.map((g) => `
      <div class="pic-group ${g.n === null ? 'unknown' : ''}">
        <div class="pic-cap">${esc(g.cap)}</div>
        ${g.n === null ? `<div class="pic-q"><span class="pic-e faded">${g.emoji}</span><span class="q">?</span></div>` : things(g.n, g.emoji)}
      </div>`).join('')}</div>`;
  }

  // A number up to 20 as dots in ten frames (two rows of five per ten).
  function tenFrames(n) {
    const frames = Math.max(1, Math.ceil(n / 10));
    const r = 9, gap = 22, w = 5 * gap + 8, h = 2 * gap + 8;
    let out = '';
    for (let f = 0; f < frames; f++) {
      const y0 = f * (h + 6);
      out += `<rect x="1" y="${y0 + 1}" width="${w - 2}" height="${h - 2}" rx="6" class="frame"></rect>`;
      for (let i = 0; i < 10; i++) {
        const k = f * 10 + i;
        const cx = 4 + gap / 2 + (i % 5) * gap;
        const cy = y0 + 4 + gap / 2 + Math.floor(i / 5) * gap;
        out += `<circle cx="${cx}" cy="${cy}" r="${r}" class="${k < n ? 'dot' : 'hole'}"></circle>`;
      }
    }
    return `<svg class="tenframe" viewBox="0 0 ${w} ${frames * (h + 6) - 6}" aria-hidden="true">${out}</svg>`;
  }

  function countersHtml(p) {
    return `<div class="pic counters" aria-hidden="true">${p.eq.map((t) => {
      if (typeof t === 'number') return `<div class="pic-num">${t <= 20 ? tenFrames(t) : ''}<div class="pic-count">${t}</div></div>`;
      if (t === '□' || t === '?') return '<div class="pic-num"><div class="pic-q"><span class="q">?</span></div></div>';
      if (t === '○') return '<div class="pic-op circle">○</div>';
      return `<div class="pic-op">${esc(t)}</div>`;
    }).join('')}</div>`;
  }

  function cardsHtml(p) {
    return `<div class="pic cards">
      <div class="pic-cards">${p.cards.map((c) => `
        <div class="pic-card ${c.ask ? 'ask' : ''}">
          <div class="pic-e big">${c.emoji}</div>
          <div class="pic-name">${esc(c.name)}</div>
          ${c.line ? `<div class="pic-line">${esc(c.line)}</div>` : ''}
          ${c.ask && !String(c.line).includes('?') ? '<div class="pic-ask">?</div>' : ''}
        </div>`).join('')}
      </div>
      ${p.footer ? `<div class="pic-footer"><span class="pic-e">${p.footer.emoji}</span> ${esc(p.footer.text)}</div>` : ''}
    </div>`;
  }

  function html(p) {
    if (!p) return '';
    if (p.kind === 'groups') return groupsHtml(p);
    if (p.kind === 'counters') return countersHtml(p);
    if (p.kind === 'cards') return cardsHtml(p);
    return '';
  }

  return { html };
})();
