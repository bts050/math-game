// bars.js: the bar-model engine. Draws Singapore-math bar models as SVG from
// plain data, so templates can describe a model and play.js can draw it.
//
// A model:
//   { rows: [row, ...],
//     total: { label } | null      bracket on the right over every row ("547", "?")
//     diff:  { label, from, to } | null   bracket above row 0 from width `from`
//                                         to width `to` (in units), for "how many more" }
// A row:
//   { name, ask: true when this row is what the question asks for,
//     units: n                     n equal units, and/or
//     extras: k, extraLabel, extraW   k extra pieces after the units (each extraW
//                                     units wide, labelled, e.g. "24")
//     segments: [seg, ...]         or the segments themselves, for other skills }
// A segment:
//   { w: width in units, kind: 'unit' | 'extra' | 'blank', label,
//     shade: true or 1 (shaded), 2 (shaded in a second colour, for a second part),
//     sub: n  split this segment into n equal smaller pieces (used to re-split
//             only what is left, as in "5/8 of the rest") }
//
// Rows are drawn to one scale: the widest row fills the bar area.

MG.bars = (() => {
  const esc = (s) => MG.util.escapeHtml(String(s));

  // A row's segments, whichever way it was described.
  function segmentsOf(row) {
    if (row.segments) return row.segments;
    const segs = [];
    for (let i = 0; i < (row.units || 0); i++) segs.push({ w: 1, kind: 'unit' });
    for (let i = 0; i < (row.extras || 0); i++) segs.push({ w: row.extraW || 0.5, kind: 'extra', label: row.extraLabel });
    return segs;
  }

  const widthOf = (row) => segmentsOf(row).reduce((n, s) => n + s.w, 0);

  // opts.small: a smaller drawing for the work area. opts.ghost: faint (a model
  // to copy). opts.scaleUnits: draw to this many units wide (to keep the scale
  // steady while a kid builds the bars).
  function svg(model, { small = false, ghost = false, scaleUnits = 0, label = '' } = {}) {
    const rows = model.rows;
    const W = 600;
    // the name column fits the longest name (about 11 px a letter at 20 px bold)
    const nameW = Math.min(190, Math.max(90, 24 + 11 * Math.max(...rows.map((r) => String(r.name).length))));
    const right = model.total ? 86 : 20;
    const barW = W - nameW - right;
    const rowH = 46;
    const gap = 20;
    const top = model.diff ? 40 : 10;
    const maxUnits = Math.max(scaleUnits, ...rows.map(widthOf), 1);
    const u = barW / maxUnits;
    const H = top + rows.length * rowH + (rows.length - 1) * gap + (rows[rows.length - 1].ask ? 30 : 12);
    let out = '';

    rows.forEach((row, r) => {
      const y = top + r * (rowH + gap);
      out += `<text x="${nameW - 12}" y="${y + rowH / 2}" dy="0.35em" text-anchor="end" class="bar-name">${esc(row.name)}</text>`;
      if (row.ask) out += `<text x="${nameW - 12}" y="${y + rowH + 12}" dy="0.35em" text-anchor="end" class="bar-ask">?</text>`;
      let x = nameW;
      for (const s of segmentsOf(row)) {
        const w = s.w * u;
        out += `<rect x="${x}" y="${y}" width="${w}" height="${rowH}" class="seg ${s.kind || 'unit'} ${s.shade === 2 ? 'shade2' : s.shade ? 'shade' : ''}"></rect>`;
        if (s.sub > 1) {
          for (let i = 1; i < s.sub; i++) out += `<line x1="${x + (w * i) / s.sub}" y1="${y}" x2="${x + (w * i) / s.sub}" y2="${y + rowH}" class="sub"></line>`;
        }
        if (s.label !== undefined && s.label !== null && s.label !== '') {
          out += `<text x="${x + w / 2}" y="${y + rowH / 2}" dy="0.35em" text-anchor="middle" class="seg-label">${esc(s.label)}</text>`;
        }
        x += w;
      }
      if (!segmentsOf(row).length) out += `<line x1="${nameW}" y1="${y}" x2="${nameW}" y2="${y + rowH}" class="empty"></line>`;
    });

    if (model.total) {
      const x = nameW + Math.max(...rows.map(widthOf)) * u + 10;
      const y1 = top;
      const y2 = top + rows.length * rowH + (rows.length - 1) * gap;
      out += `<path d="M${x} ${y1} q10 0 10 10 V${(y1 + y2) / 2 - 8} l8 8 l-8 8 V${y2 - 10} q0 10 -10 10" class="brace"></path>`;
      out += `<text x="${x + 24}" y="${(y1 + y2) / 2}" dy="0.35em" class="brace-label">${esc(model.total.label)}</text>`;
    }
    if (model.diff) {
      const x1 = nameW + model.diff.from * u;
      const x2 = nameW + model.diff.to * u;
      const y = top - 6;
      const mid = (x1 + x2) / 2;
      out += `<path d="M${x1} ${y} q0 -10 10 -10 H${mid - 8} l8 -8 l8 8 H${x2 - 10} q10 0 10 10" class="brace"></path>`;
      out += `<text x="${mid}" y="${y - 26}" dy="0.35em" text-anchor="middle" class="brace-label">${esc(model.diff.label)}</text>`;
    }

    const aria = label || rows.map((row) => `${row.name}: ${row.units || 0} units${row.extras ? ` and ${row.extras} extra` : ''}`).join(', ');
    return `<svg class="bars ${small ? 'small' : ''} ${ghost ? 'ghost' : ''}" viewBox="0 0 ${W} ${H}" role="img" aria-label="Bar model. ${esc(aria)}">${out}</svg>`;
  }

  return { svg, segmentsOf, widthOf };
})();
