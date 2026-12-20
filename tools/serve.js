#!/usr/bin/env node
// serve.js: a tiny local web server for testing, plain Node, no packages.
// Serves dist/ at /math-game/, the same subpath GitHub Pages uses, so a path
// that only works at the site root shows up here as a broken page.
//
//   node tools/serve.js            build, then serve on port 8080
//   node tools/serve.js --port 9000
//
// Open http://localhost:8080/math-game/ on this PC. Offline mode and install
// work on localhost. The tablet can open the "Wi-Fi" address it prints, but
// browsers only allow offline mode there after the Chrome flag described in
// CLAUDE.md ("Testing on the real tablet").
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { build } = require('./build');

const BASE = '/math-game/';
const DIST = path.join(__dirname, '..', 'dist');
const portArg = process.argv.indexOf('--port');
const PORT = portArg > -1 ? Number(process.argv[portArg + 1]) : 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.json': 'application/json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

build();

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/' || url.pathname === '/math-game') {
    res.writeHead(302, { Location: BASE });
    return res.end();
  }
  if (!url.pathname.startsWith(BASE)) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end(`Not found. The game lives at ${BASE} (like on GitHub Pages).`);
  }
  let rel = decodeURIComponent(url.pathname.slice(BASE.length)) || 'index.html';
  const file = path.normalize(path.join(DIST, rel));
  if (!file.startsWith(DIST) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain' });
    return res.end('Not found');
  }
  res.writeHead(200, {
    'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream',
    // Like GitHub Pages: a short cache, so testing updates behaves the same way.
    'Cache-Control': 'max-age=600',
  });
  fs.createReadStream(file).pipe(res);
}).listen(PORT, '0.0.0.0', () => {
  console.log(`\nOn this PC:   http://localhost:${PORT}${BASE}`);
  for (const addrs of Object.values(os.networkInterfaces())) {
    for (const a of addrs || []) {
      if (a.family === 'IPv4' && !a.internal) console.log(`Over Wi-Fi:   http://${a.address}:${PORT}${BASE}`);
    }
  }
  console.log('\nStop with Ctrl+C. Run it again after changing a source file (it rebuilds on start).');
});
