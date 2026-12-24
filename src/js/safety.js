// safety.js: the rules that stop progress being lost by accident. Pure
// functions with no browser APIs, so test/safety.test.js can run them in Node.
//
// Removing a player only hides them: kids record `removed_at`. For KEEP_DAYS
// they can be brought back from the parent page, then they are deleted for good.
//
// The parent page opens with a 4-digit PIN (meta `parent_pin`, this device only,
// never in a backup). It keeps kids out; it is not strong security. There is no
// login to reset it, so a forgotten PIN can be replaced RESET_HOURS after asking
// (meta `pin_reset_asked_at`). Typing the right PIN cancels that.

//
// saveNotice() decides which note for grown-ups "Who's playing?" shows.

MG.safety = (() => {
  const BACKUP_REMINDER_DAYS = 14;
  const KEEP_DAYS = 30;
  const PIN_LENGTH = 4;
  const RESET_HOURS = 24;
  const HOUR = 3600000;

  const isRemoved = (kid) => !!(kid && kid.removed_at);

  // Whole days left to bring a removed player back; 0 once the time is up.
  // If the device's clock went backwards, it never shows more than KEEP_DAYS.
  function daysLeft(removedAt, now) {
    const left = KEEP_DAYS - (new Date(now) - new Date(removedAt)) / (24 * HOUR);
    if (Number.isNaN(left)) return KEEP_DAYS; // unreadable date: keep the player
    return Math.min(KEEP_DAYS, Math.max(0, Math.ceil(left)));
  }

  const expired = (kid, now) => isRemoved(kid) && daysLeft(kid.removed_at, now) === 0;

  const validPin = (pin) => new RegExp(`^\\d{${PIN_LENGTH}}$`).test(String(pin ?? ''));

  // Hours until a forgotten PIN can be replaced: null if nobody asked, 0 when ready.
  function resetHoursLeft(askedAt, now) {
    if (!askedAt) return null;
    const left = RESET_HOURS - (new Date(now) - new Date(askedAt)) / HOUR;
    return Math.min(RESET_HOURS, Math.max(0, Math.ceil(left)));
  }

  const backupDue = (lastBackup, now) => !lastBackup || MG.util.daysBetween(lastBackup, now) > BACKUP_REMINDER_DAYS;

  // 'unprotected': the browser may clear the saves, or this is a private tab.
  // 'backup': the saves are only on this device and it's time for a copy.
  // persisted is null when the browser doesn't say.
  function saveNotice({ players, problems, persisted, installed, lastBackup, now }) {
    if (!players) return null;
    const due = problems > 0 && backupDue(lastBackup, now);
    if (persisted === false && (!installed || due)) return 'unprotected';
    return due ? 'backup' : null;
  }

  return { BACKUP_REMINDER_DAYS, backupDue, saveNotice, KEEP_DAYS, PIN_LENGTH, RESET_HOURS, isRemoved, daysLeft, expired, validPin, resetHoursLeft };
})();
