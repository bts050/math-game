// back.js: the device's Back (Android's back swipe or button, the browser's Back).
// Without this, one swipe leaves the game from any screen. While any screen but
// "Who's playing?" is open, one extra history entry (the guard) takes the Back
// instead, and the game does what its own ← button does:
//   scratch pad, word card or question open: close it
//   part-way through a problem:              ask first (the problem is kept either way)
//   anywhere else:                           one screen back
// Browsers ignore a guard added since the last touch (so a page can't trap
// anyone): two swipes in a row with no tap between can still leave. That loses
// nothing, because the unfinished problem is saved (see play.js).
//
// iPhone and iPad: when iOS runs a swipe back itself, it slides in a picture of
// the screen before and can keep it up for 3 seconds, hiding what the game shows
// underneath. So there the game blocks the iOS swipe and reads the swipe from the
// left edge itself. Opened from the home screen icon it adds no guard either:
// with nothing to go back to, iOS has no swipe of its own to run.

MG.back = (() => {
  const EDGE = 24; // px from the left edge where a back swipe starts
  const SWIPE = 50; // px to the right that make it one
  const isIos = 'standalone' in navigator; // only Safari's engine has it
  const armed = () => !!(history.state && history.state.mgGuard);

  function arm() {
    if (navigator.standalone === true) return; // iOS, from the home screen icon
    if (!armed()) history.pushState({ mgGuard: true }, '');
  }

  function goBack() {
    if (MG.scratch.isOpen()) return MG.scratch.close();
    const modal = MG.ui.$('#modal');
    if (!modal.hidden) {
      const no = MG.ui.$('[data-v="0"], [data-close]', modal);
      if (no) no.click();
      return;
    }
    if (MG.app.state.screen === 'who') return;
    if (MG.app.state.screen === 'play' && MG.play.busy()) return MG.play.askToStop();
    const b = MG.ui.$('#back, #cancel, #done');
    if (b) b.click();
  }

  function watchEdge() {
    let start = null;
    const at = (e) => e.changedTouches[0];
    document.addEventListener('touchstart', (e) => {
      start = null;
      if (e.touches.length > 1 || at(e).clientX > EDGE || MG.app.state.screen === 'who') return;
      if (e.cancelable) e.preventDefault(); // keeps iOS from starting its own swipe
      if (e.target.closest('canvas')) return; // writing on the scratch pad
      start = { x: at(e).clientX, y: at(e).clientY, target: e.target };
    }, { passive: false });
    document.addEventListener('touchmove', (e) => {
      if (!start) return;
      if (e.touches.length > 1) { start = null; return; }
      const dx = at(e).clientX - start.x;
      const dy = Math.abs(at(e).clientY - start.y);
      if (dx < SWIPE || dx < dy * 1.5) return;
      start = null;
      goBack();
    }, { passive: true });
    document.addEventListener('touchend', (e) => {
      // Blocking the swipe also blocks the tap, so a plain tap is passed on here.
      if (start && Math.hypot(at(e).clientX - start.x, at(e).clientY - start.y) < 10) start.target.click();
      start = null;
    });
    document.addEventListener('touchcancel', () => { start = null; });
  }

  function init() {
    if (isIos) watchEdge();
    window.addEventListener('popstate', () => {
      if (armed()) return; // forward again onto the guard
      goBack();
      if (MG.app.state.screen !== 'who') arm();
    });
  }

  return { init, arm };
})();
