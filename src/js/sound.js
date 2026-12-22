// sound.js: short sound effects, made on the device with the Web Audio API
// (no sound files, so they work offline and add nothing to download).
//   right()    a quick two-note ding for a right step
//   wrong()    a soft low "hmm" for a wrong try
//   perfect()  a little fanfare for a 3-star problem
//   unlock()   a bigger fanfare when Quick solve opens
//   tap()      a soft click for every button (added below for the whole page)
// Browsers only allow sound after a tap, which is always true here.
// Each kid can turn sounds off (kid.settings.sound, on unless set to false);
// screens call forKid() with the kid playing, or null on shared screens.

MG.sound = (() => {
  let ctx = null;
  let muted = false;
  const forKid = (kid) => { muted = !!kid && kid.settings?.sound === false; };

  function audio() {
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return ctx;
    } catch (e) {
      return null;
    }
  }

  // One note: frequency in Hz, start and length in seconds from now.
  function note(ac, freq, start, length, { type = 'triangle', volume = 0.18 } = {}) {
    const t = ac.currentTime + start;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(gain).connect(ac.destination);
    osc.start(t);
    osc.stop(t + length + 0.05);
  }

  function play(notes) {
    if (muted) return false;
    const ac = audio();
    if (!ac) return false;
    try {
      notes.forEach(([freq, start, length, opts]) => note(ac, freq, start, length, opts));
      return true;
    } catch (e) {
      return false;
    }
  }

  const right = () => play([[784, 0, 0.14], [1047, 0.1, 0.3]]); // G5, C6
  const wrong = () => play([[220, 0, 0.28, { type: 'sine', volume: 0.2 }], [196, 0.16, 0.34, { type: 'sine', volume: 0.2 }]]);
  // C, E, G, then a long high C with a sparkle on top.
  const perfect = () => play([
    [523, 0, 0.16], [659, 0.13, 0.16], [784, 0.26, 0.16],
    [1047, 0.4, 0.7, { volume: 0.22 }], [1319, 0.4, 0.7, { volume: 0.1 }],
    [1568, 0.62, 0.18, { type: 'sine', volume: 0.08 }], [2093, 0.74, 0.3, { type: 'sine', volume: 0.08 }],
  ]);

  // Two rising runs and a bright chord.
  const unlock = () => play([
    [523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.16],
    [659, 0.5, 0.12], [784, 0.6, 0.12], [1047, 0.7, 0.12], [1319, 0.8, 0.16],
    [1047, 1.0, 0.9, { volume: 0.2 }], [1319, 1.0, 0.9, { volume: 0.12 }], [1568, 1.0, 0.9, { volume: 0.1 }],
    [2093, 1.2, 0.25, { type: 'sine', volume: 0.07 }], [2637, 1.35, 0.3, { type: 'sine', volume: 0.06 }],
  ]);
  const tap = () => play([[880, 0, 0.07, { type: 'sine', volume: 0.07 }], [1320, 0.015, 0.05, { type: 'sine', volume: 0.03 }]]);

  // Every button on every screen clicks when it is pressed.
  if (typeof document !== 'undefined') {
    document.addEventListener('pointerdown', (e) => {
      const b = e.target.closest && e.target.closest('button');
      if (b && !b.disabled) MG.sound.tap();
    }, { passive: true });
  }

  return { right, wrong, perfect, unlock, tap, forKid, isMuted: () => muted };
})();
