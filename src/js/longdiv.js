// longdiv.js: draws a long division the way it is written on paper, from
// plain data, so the long division template can describe each stage and
// play.js (work area), pictures.js (question screen) and glossary.js (word
// cards) can draw it.
//
// A layout:
//   { d: divisor (number), D: dividend (string of digits),
//     q: [digit or null, …] one per dividend column, the quotient so far,
//     lines: [{ text, end, minus, rule }]  the working under the dividend:
//            text: the number, end: the dividend column of its last digit,
//            minus: a "−" before it, rule: a line under it,
//     hi:   [first, last] dividend columns to ring (the part being divided),
//     down: a dividend column with an arrow under it (the digit brought down),
//     mark: 'divisor' | 'quotient' | 'remainder' ring that part (word cards) }
// Digits sit in columns, so every number lines up under the dividend.

MG.longdiv = (() => {
  const esc = (s) => MG.util.escapeHtml(String(s));

  function html(L) {
    const n = L.D.length;
    const cells = [];
    // grid column 1 is the divisor; dividend column c is grid column c + 2
    const at = (row, col, content, cls = '') => cells.push(`<span class="ld-c ${cls}" style="grid-row:${row};grid-column:${col}">${content}</span>`);

    // row 1: the quotient
    (L.q || []).forEach((v, c) => {
      if (v !== null && v !== undefined) at(1, c + 2, esc(v), `ld-q ${L.mark === 'quotient' ? 'ld-mark' : ''}`);
    });
    // row 2: divisor ) dividend
    at(2, 1, esc(L.d), `ld-d ${L.mark === 'divisor' ? 'ld-mark' : ''}`);
    for (let c = 0; c < n; c++) {
      const inHi = L.hi && c >= L.hi[0] && c <= L.hi[1];
      const edge = inHi ? `${c === L.hi[0] ? 'hi-l' : ''} ${c === L.hi[1] ? 'hi-r' : ''}` : '';
      at(2, c + 2, esc(L.D[c]), `ld-top ${c === 0 ? 'ld-first' : ''} ${inHi ? `ld-hi ${edge}` : ''} ${L.down === c ? 'ld-down' : ''}`);
    }
    // the working
    (L.lines || []).forEach((line, i) => {
      const row = i + 3;
      const t = String(line.text);
      const last = (L.lines || []).length - 1;
      const start = line.end - t.length + 1;
      for (let k = 0; k < t.length; k++) {
        const isRem = L.mark === 'remainder' && i === last;
        at(row, start + k + 2, esc(t[k]), `${line.rule ? 'ld-rule' : ''} ${isRem ? 'ld-mark' : ''}`);
      }
      if (line.minus) at(row, start + 1, '−', 'ld-minus');
    });
    const said = `${L.D} divided by ${L.d}`;
    return `<div class="ld" role="img" aria-label="Long division: ${esc(said)}"><div class="ld-grid" style="grid-template-columns:auto repeat(${n}, 1.05em)">${cells.join('')}</div></div>`;
  }

  return { html };
})();
