// Loads browser source files into a sandbox so their pure logic can be tested in Node.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function loadMG(files) {
  const ctx = vm.createContext({ crypto: globalThis.crypto, console });
  ctx.globalThis = ctx;
  for (const f of files) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'), ctx, { filename: f });
  }
  return ctx.MG;
}

module.exports = { loadMG };
