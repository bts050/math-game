# Math Game

A Singapore math practice game that teaches the process of solving a problem, not just the answer. Grade 1 and grade 5, following Dimensions Math.

It is one self-contained web page that works offline once added to the home screen. No account, no server: progress is saved on each device, with backup and restore files on the parent page (press and hold the ⚙️ button for 3 seconds).

Play: https://bts050.github.io/math-game/ (once GitHub Pages is switched on)

Development notes, file layout and how to test offline mode: [CLAUDE.md](CLAUDE.md).

```
node tools/build.js          # build dist/
node --test test/*.test.js   # tests
node tools/serve.js          # local preview at http://localhost:8080/math-game/
```
