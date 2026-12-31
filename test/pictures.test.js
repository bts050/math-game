// Question-screen pictures: every problem has one, it matches the question,
// and it never shows the answer.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const { loadMG } = require('./helpers');

const MG = loadMG(['js/util.js', 'js/skills.js', 'js/bars.js', 'js/pictures.js', 'js/templates/shared.js',
  'js/templates/g1_story.js', 'js/templates/g1_missing.js', 'js/templates/g1_bonds.js', 'js/templates/g1_make10.js', 'js/templates/g1_from10.js', 'js/templates/g1_compare.js', 'js/templates/g1_tensones.js', 'js/templates/g1_within100.js', 'js/templates/g5_tens.js', 'js/templates/g5_compensation.js', 'js/templates/g5_decimals.js', 'js/templates/g5_ratio.js', 'js/templates/g5_rate.js', 'js/templates/g5_percentage.js', 'js/templates/g5_units.js', 'js/templates/g5_mixed.js', 'js/templates/g5_multfrac.js']);
const N = 1000;

function each(skill, fn) {
  const tpl = MG.templates[skill];
  for (let tier = 1; tier <= tpl.tiers; tier++) {
    for (let i = 0; i < N; i++) fn(tpl.generate(tier), tier);
  }
}

function cleanHtml(p) {
  const html = MG.pictures.html(p.picture);
  assert.ok(html.length > 50, 'picture drawn');
  assert.ok(!/undefined|NaN|null|\{\w\}/.test(html), `picture text is filled in: ${html.slice(0, 200)}`);
  return html;
}

test('Story to equation: groups in story order, one "?" and never the answer', () => {
  each('g1.story_to_equation', (p) => {
    const pic = p.picture;
    assert.strictEqual(pic.kind, 'groups');
    assert.strictEqual(pic.groups.length, 3);
    assert.strictEqual(pic.groups.filter((g) => g.n === null).length, 1, 'one unknown');
    const known = pic.groups.filter((g) => g.n !== null).map((g) => g.n);
    for (const n of known) assert.ok(p.prompt.text.includes(String(n)), `${n} is in the story`);
    assert.ok(pic.groups.every((g) => g.emoji && g.cap), 'every group has a picture and a caption');
    cleanHtml(p);
  });
});

test('Comparing with bars: two rows in story order, the unknown as "?" and never the answer', () => {
  each('g1.comparing_bars', (p) => {
    const pic = p.picture;
    assert.strictEqual(pic.kind, 'compare');
    assert.strictEqual(pic.rows.length, 2);
    for (const r of pic.rows) if (r.n !== null) assert.ok(p.prompt.text.includes(String(r.n)), `${r.n} is in the story`);
    if (p.data.type.startsWith('diff')) {
      assert.ok(pic.rows.every((r) => r.n !== null) && ['more', 'fewer'].includes(pic.diff));
    } else {
      assert.strictEqual(pic.rows[1].n, null, 'the person asked about is the ?');
      assert.strictEqual(pic.diff, false);
    }
    const html = cleanHtml(p);
    if (p.data.type.startsWith('diff') && p.data.big <= 20) {
      assert.strictEqual((html.match(/cmp-cell extra/g) || []).length, p.data.diff, 'the extras stick out');
    }
  });
});

test('Missing numbers: counters for the equation on screen', () => {
  each('g1.missing_numbers', (p) => {
    assert.strictEqual(p.picture.kind, 'counters');
    assert.deepStrictEqual([...p.picture.eq], [...p.prompt.eq]);
    const html = cleanHtml(p);
    if (p.prompt.eq.includes('□')) assert.ok(html.includes('?'), 'the box shows as ?');
  });
});

test('Units method: a card per bar row, the asked one marked', () => {
  each('g5.units_method', (p) => {
    assert.strictEqual(p.picture.kind, 'cards');
    const rows = p.steps[0].rows;
    assert.strictEqual(p.picture.cards.length, rows.length);
    assert.strictEqual(p.picture.cards.filter((c) => c.ask).length, 1, 'one card is asked');
    const html = cleanHtml(p);
    assert.ok(!html.includes(`>${p.data.answer}<`), 'the answer is not shown');
  });
});

test('Tens and ones: blocks or a number line, never the answer', () => {
  each('g1.tens_ones', (p) => {
    const pic = p.picture;
    const html = cleanHtml(p);
    if (p.data.form === 'moreLess') {
      assert.strictEqual(pic.kind, 'jump');
      assert.strictEqual(pic.start, p.data.n);
    } else {
      assert.strictEqual(pic.kind, 'blocks');
      for (const it of pic.items) {
        if (it.tens === null) { assert.strictEqual(p.data.form, 'split'); continue; }
        if (it.label !== '?') assert.strictEqual(it.label, 10 * it.tens + it.ones);
        assert.strictEqual((html.match(/blk-ten/g) || []).length >= 10 * it.tens, true);
      }
      if (p.data.form === 'build' || p.data.form === 'onesFirst') assert.ok(!html.includes(`>${p.data.answer}<`), 'the answer is not shown');
    }
  });
  const html = MG.pictures.html({ kind: 'blocks', items: [{ tens: 3, ones: 4, label: '?' }] });
  assert.strictEqual((html.match(/class="blk-ten"/g) || []).length, 30);
  assert.strictEqual((html.match(/class="blk-one"/g) || []).length, 4);
});

test('Decimals: the numbers in a place-value chart, lined up at the point, never the answer', () => {
  each('g5.decimals', (p) => {
    const pic = p.picture;
    assert.strictEqual(pic.kind, 'decimal');
    assert.strictEqual(pic.rows[0].n, p.data.n);
    const html = cleanHtml(p);
    for (const r of pic.rows) assert.ok(String(r.n).replace('.', '').split('').every((c) => html.includes(`>${c}<`)));
    if (p.data.form !== 'digitValue') assert.ok(html.includes('class="q"'), 'the answer is a ?');
    if (p.data.form === 'digitValue') assert.strictEqual((html.match(/pv-mark/g) || []).length, 1, 'the digit is ringed');
  });
});

test('Add and subtract within 100: both numbers as blocks, then "= ?"', () => {
  each('g1.within_100', (p) => {
    assert.strictEqual(p.picture.kind, 'blocks');
    assert.strictEqual(p.picture.items.length, 2);
    const html = cleanHtml(p);
    assert.ok(html.includes('class="q"') && html.includes('pic-op'));
    const tens = p.picture.items.reduce((n, it) => n + it.tens, 0);
    assert.strictEqual((html.match(/class="blk-ten"/g) || []).length, 10 * tens);
  });
});

test('Ratio: coloured groups, people cards or a ratio drawn as boxes, never the answer', () => {
  each('g5.ratio', (p) => {
    const html = cleanHtml(p);
    const kind = { simplest: 'groups', equivalent: 'ratio' }[p.data.form] || 'cards';
    assert.strictEqual(p.picture.kind, kind);
    if (kind === 'ratio') assert.strictEqual((html.match(/class="q"/g) || []).length, 1);
    if (kind === 'cards') assert.strictEqual(p.picture.cards.filter((c) => c.ask).length, p.prompt.question.includes('altogether') ? 0 : 1);
    if (kind === 'cards') assert.ok(!html.includes(`>${p.data.answer}<`), 'the answer is not shown');
  });
});

test('Rate: a table of what the story gives, never the answer', () => {
  each('g5.rate', (p) => {
    assert.strictEqual(p.picture.kind, 'ratetable');
    const html = cleanHtml(p);
    for (const r of p.picture.rows) assert.strictEqual(r.length, p.picture.head.length);
    if (p.data.form !== 'betterBuy') assert.ok(html.includes('class="q"'), 'the unknown is a ?');
  });
});

test('Percentage: a fraction bar or a percent bar, never the answer', () => {
  each('g5.percentage', (p) => {
    const html = cleanHtml(p);
    assert.strictEqual(p.picture.kind, p.data.form === 'fracToPct' ? 'fracbars' : 'bars');
    assert.ok(!html.includes(`>${p.data.answer}%<`), 'the answer is not shown');
  });
});

test('ten frames hold the right number of dots', () => {
  for (const n of [1, 5, 10, 13, 20]) {
    const html = MG.pictures.html({ kind: 'counters', eq: [n] });
    assert.strictEqual((html.match(/class="dot"/g) || []).length, n);
  }
});

test('+ and − buttons say add and subtract', () => {
  const opts = MG.tpl.signOptions();
  assert.strictEqual(opts.map((o) => o.sub).join(','), 'add,subtract');
  each('g1.missing_numbers', (p) => {
    for (const st of [...p.steps, p.solve]) {
      if (st.kind === 'choice' && st.options.some((o) => o.id === '+')) {
        assert.ok(st.options.every((o) => o.sub), 'sign buttons have their words');
        assert.ok(!/take away\?/i.test(st.prompt), 'asks add or subtract');
      }
    }
  });
});

test('a colour in the story is drawn in that colour, on every device', () => {
  const COLOURS = ['red', 'blue', 'orange', 'green', 'yellow', 'pink'];
  const shapeOk = (e) => {
    const m = /^shape:(\w+):(\w+)$/.exec(e);
    return !m || (MG.pictures.SHAPES[m[1]] && MG.pictures.COLOURS[m[2]]);
  };
  each('g1.story_to_equation', (p) => {
    for (const g of p.picture.groups) {
      assert.ok(shapeOk(g.emoji), `known shape and colour: ${g.emoji}`);
      if (COLOURS.includes(g.cap)) assert.strictEqual(g.emoji, `shape:${g.emoji.split(':')[1]}:${g.cap}`, `"${g.cap}" group drawn ${g.emoji}`);
    }
    const said = COLOURS.filter((c) => new RegExp(`\\b${c}\\b`).test(p.prompt.text));
    if (said.length) {
      // the colours named in the story are the colours drawn, and a group that
      // holds several colours is drawn plain, so it gives nothing away
      const drawn = p.picture.groups.map((g) => (g.emoji.startsWith('shape:') ? g.emoji.split(':')[2] : null));
      for (const c of said) assert.ok(drawn.includes(c), `${c} is drawn in: ${p.prompt.text}`);
      for (const c of drawn) assert.ok(c === null || c === 'plain' || said.includes(c), `${c} drawn but not in: ${p.prompt.text}`);
    }
    if (/shape:/.test(JSON.stringify(p.picture))) assert.ok(MG.pictures.html(p.picture).includes('<svg class="pic-s"'), 'shape drawn as a picture');
  });
});

test('Units method: every person has the same picture, whatever the name', () => {
  each('g5.units_method', (p) => {
    if (p.data.type === 'prices') return;
    assert.ok(p.picture.cards.every((c) => c.emoji === '🧑'), p.picture.cards.map((c) => c.emoji).join(' '));
  });
});

test('Number bonds: the bond on screen with the unknown as "?"', () => {
  each('g1.number_bonds', (p) => {
    assert.strictEqual(p.picture.kind, 'bond');
    const html = cleanHtml(p);
    assert.ok(html.includes('class="q"'), 'the ? is drawn');
    assert.ok(!html.includes(`>${p.data.answer}<`) || p.prompt.eq.includes(p.data.answer), 'never the answer');
  });
});

test('Multiply and divide by tens: the first number in a place-value chart, the answer as "?"', () => {
  each('g5.tens', (p) => {
    assert.strictEqual(p.picture.kind, 'placevalue');
    const html = cleanHtml(p);
    assert.ok(html.includes('class="q"'));
    assert.strictEqual((html.match(/<th>/g) || []).length, Math.max(p.picture.cols, String(p.data.eq[0]).length));
  });
});

test('Mental math by compensation: a number line from the first number to "?"', () => {
  each('g5.compensation', (p) => {
    assert.strictEqual(p.picture.kind, 'jump');
    const html = cleanHtml(p);
    assert.ok(html.includes('>?<'));
    assert.ok(!html.includes(`>${MG.util.bigNum(p.data.answer)}<`), 'never the answer');
  });
});
