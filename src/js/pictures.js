// pictures.js: the pictures on the question screen, shown before learn mode
// starts, so a kid sees what the story is about first. Templates describe a
// picture as plain data (problem.picture) and this file draws it as HTML.
// Pictures show only what the question says: the unknown is always a "?".
//
// Kinds:
//   groups    { groups: [{ n, emoji, cap }] }  story things in groups; n null is
//             the unknown. Up to 20 are drawn one by one, more as "34 × 🎈".
//             When the story names a colour, emoji is "shape:<shape>:<colour>"
//             and the thing is drawn here, so the colour is the same on every
//             device (emoji look different on Windows, Android and iPad).
//             Shapes: fish, balloon, marble, flower, sweet. Colours: red, blue,
//             orange, green, yellow, pink, plain (white: colour not told).
//   counters  { eq }  an equation with each number drawn as dots in ten frames
//             (numbers up to 20) and the box as "?".
//   cards     { cards: [{ emoji, name, line, ask }], footer: { emoji, text } }
//             one card per person or item, with what the story says about it.
//   compare   { rows: [{ cap, n, emoji }], diff }  two rows lined up one to one
//             (n null is the unknown); diff 'more'/'fewer' marks the extras as "?".
//   bond      { bond: { whole, parts: [a, b] } }  a number bond, "?" for the unknown
//   placevalue { number, op, by, cols }  the number in a place-value chart with
//             cols columns, then "× 300" (or "÷ 60") and a "?" row for the answer
//   blocks    { items: [{ tens, ones, label }], op }  each number as ten sticks
//             and ones cubes in a Tens | Ones chart, its label (a number or "?")
//             underneath; tens and ones null draw "?" in both columns; op ("+"
//             or "−") goes between two items, followed by "= ?"
//   decimal   { rows: [{ n, op, mark }], result, whole, dp }  decimals in a
//             place-value chart lined up at the decimal point (whole and dp:
//             how many columns each side), op before a row ("+", "×"), mark:
//             the decimal place to ring; result ("=", "≈" or null) adds a "?" row
//   ratio     { rows: [{ name, units, label }], ratio }  each number of a ratio as
//             that many equal boxes, then "× ?" and its value (or "?")
//   ratetable { head: [label], rows: [[cell]] }  a small table of what the story
//             gives (minutes and liters, kg and cost), "?" cells for the unknown
//   bars      { model }  a bar model (bars.js), like a percent bar
//   jump      { start, jumps: [label], dir }  a number line: from start, equal
//             jumps (each labelled, like "+999" or "+49") to a "?"; dir 'left' for −
//   longdiv   { layout }  a long division as written on paper (longdiv.js)
//   fracbars  { items: [[w, n, d]], op, times }  each mixed number or fraction as
//             w whole bars and one bar cut into d parts with n shaded, joined by
//             op; times: a whole number to multiply by, shown after the bars.

MG.pictures = (() => {
  const esc = (s) => MG.util.fractions(MG.util.escapeHtml(s)); // "5/9" drawn stacked

  const COLOURS = { red: '#e53935', blue: '#1e88e5', orange: '#fb8c00', green: '#43a047', yellow: '#fdd835', pink: '#ec6fa9', plain: '#ffffff' };
  const SHAPES = {
    fish: (c) => `<path d="M1.5 12c3-7.5 11.5-8.5 15.5-2.5l5.5-4.5v14l-5.5-4.5c-4 6-12.5 5-15.5-2.5z" fill="${c}"/><circle cx="6.5" cy="10.8" r="1.4" fill="#263238" stroke="none"/>`,
    balloon: (c) => `<path d="M12 19.5c0 2 2 2.5 0 4.5" fill="none"/><ellipse cx="12" cy="10" rx="7" ry="8.5" fill="${c}"/><path d="M10.6 18.3h2.8l-1.4 1.6z" fill="${c}"/>`,
    marble: (c) => `<circle cx="12" cy="12" r="9" fill="${c}"/><circle cx="9" cy="8.8" r="2.4" fill="#fff" stroke="none" opacity="0.7"/>`,
    flower: (c) => [0, 72, 144, 216, 288].map((a) => `<circle cx="${12 + 5.6 * Math.sin(a * Math.PI / 180)}" cy="${12 - 5.6 * Math.cos(a * Math.PI / 180)}" r="4.4" fill="${c}"/>`).join('') + '<circle cx="12" cy="12" r="3.2" fill="#fbc02d"/>',
    sweet: (c) => `<path d="M6.5 12 1.5 7.5v9zM17.5 12l5-4.5v9z" fill="${c}"/><circle cx="12" cy="12" r="6" fill="${c}"/>`,
  };
  // One story thing: an emoji, or a drawn shape when the colour matters.
  function icon(e) {
    const m = /^shape:(\w+):(\w+)$/.exec(e);
    if (!m) return e;
    return `<svg class="pic-s" viewBox="0 0 24 24" aria-hidden="true" stroke="#37474f" stroke-width="1.1" stroke-linejoin="round">${SHAPES[m[1]](COLOURS[m[2]])}</svg>`;
  }

  function things(n, emoji) {
    emoji = icon(emoji);
    if (n > 20) return `<div class="pic-many"><span class="pic-n">${n}</span> × <span class="pic-e">${emoji}</span></div>`;
    const fives = [];
    for (let i = 0; i < n; i += 5) fives.push(`<span class="pic-five">${emoji.repeat(Math.min(5, n - i))}</span>`);
    return `<div class="pic-things" aria-hidden="true">${fives.join('')}</div><div class="pic-count">${n}</div>`;
  }

  function groupsHtml(p) {
    return `<div class="pic groups">${p.groups.map((g) => `
      <div class="pic-group ${g.n === null ? 'unknown' : ''}">
        <div class="pic-cap">${esc(g.cap)}</div>
        ${g.n === null ? `<div class="pic-q"><span class="pic-e faded">${icon(g.emoji)}</span><span class="q">?</span></div>` : things(g.n, g.emoji)}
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
          <div class="pic-e big">${icon(c.emoji)}</div>
          <div class="pic-name">${esc(c.name)}</div>
          ${c.line ? `<div class="pic-line">${esc(c.line)}</div>` : ''}
          ${c.ask && !String(c.line).includes('?') ? '<div class="pic-ask">?</div>' : ''}
        </div>`).join('')}
      </div>
      ${p.footer ? `<div class="pic-footer"><span class="pic-e">${icon(p.footer.emoji)}</span> ${esc(p.footer.text)}</div>` : ''}
    </div>`;
  }

  // Two rows of story things lined up one to one, so the extra ones stick out.
  // diff ('more' or 'fewer', or false): the extras are the unknown. Up to 20 in
  // a row are drawn one by one, ten to a line; more as "34 × 🍎".
  function compareHtml(p) {
    const known = p.rows.filter((r) => r.n !== null).map((r) => r.n);
    const lined = known.every((n) => n <= 20);
    const least = Math.min(...known);
    const rows = p.rows.map((r) => {
      let body;
      if (r.n === null) body = `<div class="pic-q"><span class="pic-e faded">${icon(r.emoji)}</span><span class="q">?</span></div>`;
      else if (!lined) body = things(r.n, r.emoji);
      else body = `<div class="cmp-line">${Array.from({ length: r.n }, (_, i) => `<span class="cmp-cell ${p.diff && i >= least ? 'extra' : ''}">${icon(r.emoji)}</span>`).join('')}</div><div class="pic-count">${r.n}</div>`;
      return `<div class="cmp-row ${r.n === null ? 'unknown' : ''}"><div class="pic-cap">${esc(r.cap)}</div><div class="cmp-body">${body}</div></div>`;
    }).join('');
    const more = p.diff ? `<div class="cmp-more"><span class="q">?</span> ${esc(p.diff)}</div>` : '';
    return `<div class="pic compare">${rows}${more}</div>`;
  }

  // One bar cut into d equal parts, the first n shaded.
  function fracBar(n, d, cls = '') {
    const w = 120;
    const cells = Array.from({ length: d }, (_, i) => `<rect x="${(i * w) / d}" y="0" width="${w / d}" height="28" class="${i < n ? 'on' : ''}"/>`).join('');
    return `<svg class="fb-bar ${cls}" viewBox="-1 -1 122 30" preserveAspectRatio="none" aria-hidden="true">${cells}</svg>`;
  }
  function fracbarsHtml(p) {
    const one = ([w, n, d]) => `<div class="fb-item"><div class="fb-bars">${Array.from({ length: w }, () => fracBar(1, 1, w > 3 ? 'thin' : '')).join('')}${fracBar(n, d)}</div><div class="fb-label">${esc(w ? `${w} ${n}/${d}` : `${n}/${d}`)}</div></div>`;
    const parts = p.items.map(one).join(`<div class="pic-op">${esc(p.op)}</div>`);
    const times = p.times ? `<div class="pic-op">${esc(p.op)}</div><div class="fb-item"><div class="fb-times">${p.times}</div></div>` : '';
    return `<div class="pic fracbars">${parts}${times}<div class="pic-op">=</div><div class="fb-item"><div class="pic-q"><span class="q">?</span></div></div></div>`;
  }

  // A number bond: whole on top, two parts below (also drawn in learn steps). '□' draws an empty box.
  function bondSvg(bond, { small = false, big = false } = {}) {
    const circle = (cx, cy, v) => `
      <circle cx="${cx}" cy="${cy}" r="30" class="${v === '?' || v === '□' ? 'unknown' : ''}"></circle>
      ${v === '□'
        ? `<rect x="${cx - 13}" y="${cy - 13}" width="26" height="26" rx="4" class="box-mark"></rect>`
        : `<text x="${cx}" y="${cy}" dy="0.36em" text-anchor="middle" class="${v === '?' ? 'q' : ''}">${esc(v)}</text>`}`;
    return `
      <svg class="bond ${small ? 'small' : ''} ${big ? 'big' : ''}" viewBox="0 0 200 150" role="img"
        aria-label="Number bond: whole ${esc(bond.whole)}, parts ${esc(bond.parts[0])} and ${esc(bond.parts[1])}">
        <line x1="100" y1="40" x2="50" y2="112"></line>
        <line x1="100" y1="40" x2="150" y2="112"></line>
        ${circle(100, 36, bond.whole)}
        ${circle(50, 114, bond.parts[0])}
        ${circle(150, 114, bond.parts[1])}
      </svg>`;
  }

  const PLACES = ['1s', '10s', '100s', '1,000s', '10,000s', '100,000s', '1,000,000s'];
  function placevalueHtml(p) {
    const n = Math.min(Math.max(p.cols, String(p.number).length), PLACES.length);
    const ds = String(p.number).padStart(n, ' ').split('');
    const head = PLACES.slice(0, n).reverse().map((h) => `<th>${h}</th>`).join('');
    return `<div class="pic placevalue"><table class="pv" aria-hidden="true">
      <tr>${head}</tr>
      <tr>${ds.map((d) => `<td>${d.trim()}</td>`).join('')}</tr>
      <tr><td class="pv-op" colspan="${n}">${esc(p.op)} ${esc(MG.util.bigNum(p.by))}</td></tr>
      <tr><td class="pv-q" colspan="${n}"><span class="q">?</span></td></tr>
    </table></div>`;
  }

  function jumpHtml(p) {
    const n = p.jumps.length;
    const L = 50; const Rx = 550; const y = 120;
    const xs = Array.from({ length: n + 1 }, (_, i) => (p.dir === 'left' ? Rx - (i * (Rx - L)) / n : L + (i * (Rx - L)) / n));
    const small = n > 4;
    const arcs = p.jumps.map((lab, i) => {
      const x1 = xs[i]; const x2 = xs[i + 1]; const mid = (x1 + x2) / 2; const h = small ? 34 : 70;
      return `<path d="M${x1} ${y - 6} Q${mid} ${y - 6 - h * 2} ${x2} ${y - 6}" class="jump-arc" marker-end="url(#jump-head)"/>
        <text x="${mid}" y="${y - 14 - h}" text-anchor="middle" class="jump-lab ${small ? 'small' : ''}">${esc(MG.util.bigNum(lab))}</text>`;
    }).join('');
    const end = xs[n];
    return `<div class="pic jump"><svg viewBox="0 0 600 170" class="jump-svg" role="img" aria-label="${esc(p.start)} ${esc(p.jumps.join(' '))} makes ?">
      <defs><marker id="jump-head" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" class="jump-headp"/></marker></defs>
      <line x1="20" y1="${y}" x2="580" y2="${y}" class="jump-line"/>
      ${xs.map((x) => `<line x1="${x}" y1="${y - 8}" x2="${x}" y2="${y + 8}" class="jump-line"/>`).join('')}
      ${arcs}
      <text x="${xs[0]}" y="${y + 38}" text-anchor="middle" class="jump-n">${esc(MG.util.bigNum(p.start))}</text>
      <rect x="${end - 30}" y="${y + 14}" width="60" height="36" rx="8" class="jump-q"/>
      <text x="${end}" y="${y + 40}" text-anchor="middle" class="jump-qt">?</text>
    </svg></div>`;
  }

  // Base-ten blocks: t sticks of ten (10 squares each) and o single cubes.
  function blocksSvg(t, o) {
    const s = 13; const g = 6; const h = 10 * s;
    const cell = (x, y, cls) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" class="${cls}"/>`;
    let tens = '';
    for (let i = 0; i < t; i++) for (let k = 0; k < 10; k++) tens += cell(1 + i * (s + g), 1 + k * s, 'blk-ten');
    let ones = '';
    for (let i = 0; i < o; i++) ones += cell(1 + (i % 2) * (s + g), 1 + h - s - Math.floor(i / 2) * (s + g / 2), 'blk-one');
    const tw = Math.max(1, t) * (s + g) - g + 2; const ow = 2 * s + g + 2;
    return {
      tens: `<svg class="blk" viewBox="0 0 ${tw} ${h + 2}" style="width:${tw * 0.9}px" aria-hidden="true">${tens}</svg>`,
      ones: `<svg class="blk" viewBox="0 0 ${ow} ${h + 2}" style="width:${ow * 0.9}px" aria-hidden="true">${ones}</svg>`,
    };
  }
  function blocksHtml(p) {
    const q = '<span class="q">?</span>';
    const items = p.items.map((it) => {
      const known = it.tens !== null && it.tens !== undefined;
      const b = known ? blocksSvg(it.tens, it.ones) : null;
      return `<div class="blk-item"><table class="blk-chart"><tr><th>Tens</th><th>Ones</th></tr>
        <tr><td>${known ? b.tens : q}</td><td>${known ? b.ones : q}</td></tr></table>
        <div class="blk-label">${it.label === '?' ? q : esc(it.label)}</div></div>`;
    });
    if (!p.op) return `<div class="pic blocks">${items.join('')}</div>`;
    return `<div class="pic blocks sum">${items.join(`<div class="pic-op">${esc(p.op)}</div>`)}<div class="blk-eq"><div class="pic-op">=</div>${q}</div></div>`;
  }

  const WHOLE_PLACES = ['Ones', 'Tens', 'Hundreds', 'Thousands'];
  const DEC_PLACES = ['Tenths', 'Hundredths', 'Thousandths'];
  function decimalHtml(p) {
    const heads = [...WHOLE_PLACES.slice(0, p.whole).reverse(), '', ...DEC_PLACES.slice(0, p.dp)];
    const cols = heads.length + 1;
    const row = (r) => {
      const [w, d = ''] = String(r.n).split('.');
      const ws = w.padStart(p.whole, ' ').split('');
      const ds = d.padEnd(p.dp, ' ').split('');
      const cell = (c, k) => `<td class="${r.mark === k ? 'pv-mark' : ''}">${c.trim()}</td>`;
      return `<tr><td class="pv-sign">${r.op ? esc(r.op) : ''}</td>${ws.map((c) => cell(c, 0)).join('')}<td class="pv-dot">${d ? '.' : ''}</td>${ds.map((c, i) => cell(c, i + 1)).join('')}</tr>`;
    };
    return `<div class="pic placevalue"><table class="pv dec" aria-hidden="true">
      <tr><th></th>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>
      ${p.rows.map(row).join('')}
      ${p.result ? `<tr><td class="pv-q" colspan="${cols}">${esc(p.result)} <span class="q">?</span></td></tr>` : ''}
    </table></div>`;
  }

  function ratioHtml(p) {
    const q = '<span class="q">?</span>';
    return `<div class="pic ratio">${p.rows.map((r) => `<div class="rt-row">
      <span class="rt-term">${esc(r.units)}</span>
      <span class="rt-boxes" aria-hidden="true">${'<i></i>'.repeat(r.units)}</span>
      <span class="rt-times">× ?</span>
      <span class="rt-val">${r.label === '?' ? q : esc(r.label)}</span></div>`).join('')}</div>`;
  }

  function ratetableHtml(p) {
    const cell = (c) => (c === '?' ? '<span class="q">?</span>' : esc(c));
    return `<div class="pic ratetable"><table class="rtab" aria-hidden="true">
      <tr>${p.head.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>
      ${p.rows.map((r) => `<tr>${r.map((c) => `<td>${cell(c)}</td>`).join('')}</tr>`).join('')}
    </table></div>`;
  }

  function html(p) {
    if (!p) return '';
    if (p.kind === 'groups') return groupsHtml(p);
    if (p.kind === 'counters') return countersHtml(p);
    if (p.kind === 'cards') return cardsHtml(p);
    if (p.kind === 'compare') return compareHtml(p);
    if (p.kind === 'fracbars') return fracbarsHtml(p);
    if (p.kind === 'bond') return `<div class="pic bond-pic">${bondSvg(p.bond, { big: true })}</div>`;
    if (p.kind === 'placevalue') return placevalueHtml(p);
    if (p.kind === 'jump') return jumpHtml(p);
    if (p.kind === 'blocks') return blocksHtml(p);
    if (p.kind === 'decimal') return decimalHtml(p);
    if (p.kind === 'ratio') return ratioHtml(p);
    if (p.kind === 'ratetable') return ratetableHtml(p);
    if (p.kind === 'bars') return `<div class="pic barpic">${MG.bars.svg(p.model)}</div>`;
    if (p.kind === 'longdiv') return `<div class="pic longdiv">${MG.longdiv.html(p.layout)}</div>`;
    return '';
  }

  return { html, icon, bondSvg, blocksSvg, SHAPES, COLOURS };
})();
