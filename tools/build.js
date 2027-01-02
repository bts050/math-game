#!/usr/bin/env node
// build.js: stitches the source files into one self-contained dist/index.html
// and copies the offline companions (sw.js, manifest, icons) next to it.
// Plain Node, no packages. Run: node tools/build.js
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const ROOT = path.join(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const PUBLIC = path.join(ROOT, 'public');
const DIST = path.join(ROOT, 'dist');

// Order matters: util.js creates the MG namespace; app.js starts the game.
const SCRIPTS = [
  'js/util.js',
  'js/skills.js',
  'js/avatars.js',
  'js/safety.js',
  'js/coins.js',
  'js/storage.js',
  'js/backup.js',
  'js/progress.js',
  'js/rewards.js',
  'js/variety.js',
  'js/bars.js',
  'js/longdiv.js',
  'js/pictures.js',
  'js/templates/shared.js',
  'js/templates/g1_story.js',
  'js/templates/g1_missing.js',
  'js/templates/g1_bonds.js',
  'js/templates/g1_make10.js',
  'js/templates/g1_from10.js',
  'js/templates/g1_compare.js',
  'js/templates/g1_tensones.js',
  'js/templates/g1_within100.js',
  'js/templates/g5_tens.js',
  'js/templates/g5_compensation.js',
  'js/templates/g5_decimals.js',
  'js/templates/g5_ratio.js',
  'js/templates/g5_rate.js',
  'js/templates/g5_percentage.js',
  'js/templates/g5_units.js',
  'js/templates/g5_mixed.js',
  'js/templates/g5_multfrac.js',
  'js/templates/g5_fractions.js',
  'js/templates/g5_longdiv.js',
  'js/ui.js',
  'js/sound.js',
  'js/glossary.js',
  'js/scratch.js',
  'js/pwa.js',
  'js/screens.js',
  'js/play.js',
  'js/back.js',
  'js/app.js',
];

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

function build() {
  const template = read(path.join(SRC, 'index.template.html'));
  const css = read(path.join(SRC, 'styles.css'));
  const js = SCRIPTS.map((f) => `// ---- ${f} ----\n${read(path.join(SRC, f))}`).join('\n');

  // A literal "</script" inside the code would end the inline <script> early.
  const safeJs = js.replace(/<\/script/gi, '<\\/script');

  let html = template
    .replace('/*@@STYLES@@*/', () => css)
    .replace('/*@@SCRIPTS@@*/', () => safeJs);

  // The version is a hash of everything that ships, so any change makes a new
  // service worker and the devices pick it up.
  const publicFiles = fs.readdirSync(PUBLIC).filter((f) => fs.statSync(path.join(PUBLIC, f)).isFile()).sort();
  const hash = crypto.createHash('sha256').update(html);
  for (const f of publicFiles) hash.update(f).update(fs.readFileSync(path.join(PUBLIC, f)));
  const version = hash.digest('hex').slice(0, 10);

  html = html.split('@@VERSION@@').join(version);

  fs.rmSync(DIST, { recursive: true, force: true });
  fs.mkdirSync(DIST, { recursive: true });
  fs.writeFileSync(path.join(DIST, 'index.html'), html);
  for (const f of publicFiles) {
    const from = path.join(PUBLIC, f);
    if (f === 'sw.js') fs.writeFileSync(path.join(DIST, f), read(from).split('@@VERSION@@').join(version));
    else fs.copyFileSync(from, path.join(DIST, f));
  }
  // An empty .nojekyll tells GitHub Pages to serve the files as they are.
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '');

  const kb = (fs.statSync(path.join(DIST, 'index.html')).size / 1024).toFixed(1);
  console.log(`Built dist/ (version ${version}, index.html ${kb} KB, ${publicFiles.length} companion files)`);
  return { version };
}

if (require.main === module) build();
module.exports = { build, SCRIPTS };
