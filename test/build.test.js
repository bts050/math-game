// Checks the built output: one self-contained page, relative paths only (so
// it works under the GitHub Pages subpath /math-game/), and a stamped version.
// Run: node --test
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { build } = require('../tools/build');
const { loadMG } = require('./helpers');

const DIST = path.join(__dirname, '..', 'dist');
const { version } = build();
const html = fs.readFileSync(path.join(DIST, 'index.html'), 'utf8');

test('every shipped file is in dist/', () => {
  for (const f of ['index.html', 'sw.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', '.nojekyll']) {
    assert.ok(fs.existsSync(path.join(DIST, f)), f);
  }
});

test('index.html is self-contained: no outside scripts, styles or fonts', () => {
  assert.doesNotMatch(html, /<script[^>]+src=/i);
  assert.doesNotMatch(html, /<link[^>]+rel="stylesheet"/i);
  assert.doesNotMatch(html, /https?:\/\/(?!www\.w3\.org)/i, 'no outside web addresses');
  assert.doesNotMatch(html, /@@(STYLES|SCRIPTS|VERSION)@@/);
});

test('all paths are relative, so the /math-game/ subpath works', () => {
  const refs = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map((m) => m[1]);
  for (const r of refs) assert.ok(!r.startsWith('/'), `absolute path ${r}`);
  assert.match(html, /register\('\.\/sw\.js'/);
  const manifest = JSON.parse(fs.readFileSync(path.join(DIST, 'manifest.webmanifest'), 'utf8'));
  for (const k of ['start_url', 'scope', 'id']) assert.ok(!manifest[k].startsWith('/'), k);
  for (const i of manifest.icons) assert.ok(!i.src.startsWith('/'), i.src);
  const sw = fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8');
  assert.doesNotMatch(sw, /['"]\/[a-z]/i, 'sw.js uses only ./ paths');
});

test('the scratch pad ships in the page, after the play screen it serves', () => {
  assert.ok(html.includes('MG.scratch = '));
  assert.ok(html.indexOf('MG.scratch = ') < html.indexOf('MG.play'), 'scratch.js comes before play.js');
});

test('the version is stamped into the page and the service worker', () => {
  assert.match(version, /^[0-9a-f]{10}$/);
  assert.ok(html.includes(`'${version}'`));
  assert.ok(fs.readFileSync(path.join(DIST, 'sw.js'), 'utf8').includes(`'${version}'`));
});

test('the skill catalogue has 8 grade 1 and 10 grade 5 skills with unique ids', () => {
  const MG = loadMG(['js/util.js', 'js/skills.js']);
  assert.strictEqual(MG.skills.forBand('g1').length, 8);
  assert.strictEqual(MG.skills.forBand('g5').length, 10);
  const ids = MG.skills.SKILLS.map((s) => s.id);
  assert.strictEqual(new Set(ids).size, ids.length);
  for (const s of MG.skills.SKILLS) assert.ok(s.curriculum && s.chapters, s.id);
});
