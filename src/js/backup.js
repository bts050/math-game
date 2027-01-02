// backup.js: the backup file format and the rules for combining a backup with
// what is already on the device. Pure functions with no browser APIs, so
// test/backup.test.js can run them in Node.
//
// File format (format 1):
//   { app: 'math-game', format: 1, schema_version, exported_at, device_name,
//     app_version, data: { kids: [], sessions: [], attempts: [], skill_overrides: [], prizes: [], spends: [] } }
// prizes and spends came with schema 2; a backup without them reads as empty lists.
//
// Combining rules (restore never deletes anything):
//   kids            added if new; an existing kid takes the backup's copy only if it was edited more recently.
//                   Removed players (removed_at): a restore never removes a player who is on the device,
//                   and it brings back a removed one if the backup has them as a normal player. One who is
//                   removed in the backup and new here arrives removed, with the full time to be brought back.
//   sessions        added if new; an open session on the device takes the backup's ended copy
//   attempts        added if new; never changed (a played problem is a fact)
//   skill_overrides newest updated_at wins, matched by kid and skill
//   prizes          added if new; newest updated_at wins (a removed prize keeps removed_at, so it stays removed)
//   spends          added if new; a decided request beats one still asked, and 'given' beats everything,
//                   so coins once spent stay spent; otherwise newest updated_at wins
// Records that belong to a kid who is in neither the device nor the backup are skipped.

MG.backup = (() => {
  const APP = 'math-game';
  const FORMAT = 1;
  const STORES = ['kids', 'sessions', 'attempts', 'skill_overrides', 'prizes', 'spends'];
  const NO_KID = ['kids', 'prizes']; // stores whose records don't belong to one kid
  const RANK = { asked: 0, cancelled: 1, declined: 1, given: 2 };
  const rank = (s) => RANK[s && s.status] ?? 0;

  function build(data, { schemaVersion, deviceName, appVersion, now }) {
    const out = {
      app: APP,
      format: FORMAT,
      schema_version: schemaVersion,
      exported_at: now,
      device_name: deviceName || '',
      app_version: appVersion || '',
      data: {},
    };
    for (const s of STORES) out.data[s] = Array.isArray(data[s]) ? data[s] : [];
    return out;
  }

  function fileName(now, deviceName) {
    const day = String(now).slice(0, 10);
    const dev = String(deviceName || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return `math-game-backup-${day}${dev ? '-' + dev : ''}.json`;
  }

  // Returns { ok: true, backup } or { ok: false, error } with a message a
  // parent can read.
  function validate(obj, { maxSchemaVersion }) {
    const bad = (error) => ({ ok: false, error });
    if (!obj || typeof obj !== 'object') return bad('This file is not a math game backup.');
    if (obj.app !== APP) return bad('This file is not a math game backup.');
    if (obj.format !== FORMAT) return bad('This backup comes from a different version of the game and cannot be read here.');
    if (typeof obj.schema_version !== 'number' || obj.schema_version > maxSchemaVersion) {
      return bad('This backup was made by a newer version of the game. Open the game online once to update it, then try again.');
    }
    if (!obj.data || typeof obj.data !== 'object') return bad('The backup file is damaged (no data).');
    for (const s of STORES) {
      const rows = obj.data[s] ?? [];
      if (!Array.isArray(rows)) return bad(`The backup file is damaged (${s}).`);
      for (const r of rows) {
        if (!r || typeof r !== 'object') return bad(`The backup file is damaged (${s}).`);
        if (s === 'skill_overrides') {
          if (typeof r.kid_id !== 'string' || typeof r.skill_id !== 'string') return bad('The backup file is damaged (skill_overrides).');
        } else if (typeof r.id !== 'string' || !r.id) {
          return bad(`The backup file is damaged (${s}).`);
        } else if (!NO_KID.includes(s) && typeof r.kid_id !== 'string') {
          return bad(`The backup file is damaged (${s}).`);
        }
      }
    }
    return { ok: true, backup: obj };
  }

  const newer = (a, b) => String(a || '') > String(b || '');

  // existing and incoming are { kids, sessions, attempts, skill_overrides }.
  // Returns { put: {store: records to write}, counts: {store: {added, updated, same}} }.
  function planMerge(existing, incoming, now = new Date().toISOString()) {
    const put = {};
    const counts = {};
    for (const s of STORES) {
      put[s] = [];
      counts[s] = { added: 0, updated: 0, same: 0 };
    }
    const keyOf = (s, r) => (s === 'skill_overrides' ? `${r.kid_id}|${r.skill_id}` : r.id);

    const kidIds = new Set([
      ...(existing.kids || []).map((k) => k.id),
      ...(incoming.kids || []).map((k) => k.id),
    ]);

    for (const s of STORES) {
      const have = new Map((existing[s] || []).map((r) => [keyOf(s, r), r]));
      for (const r of incoming[s] || []) {
        if (!NO_KID.includes(s) && !kidIds.has(r.kid_id)) continue;
        const cur = have.get(keyOf(s, r));
        if (!cur) {
          put[s].push(s === 'kids' && r.removed_at ? { ...r, removed_at: now } : r);
          counts[s].added++;
          have.set(keyOf(s, r), r); // a duplicate inside the file counts once
          continue;
        }
        if (s === 'kids' && !cur.removed_at !== !r.removed_at) {
          if (r.removed_at) {
            counts[s].same++; // removed there, still playing here: stays
          } else {
            const back = { ...(newer(r.updated_at, cur.updated_at) ? r : cur), removed_at: null, updated_at: now };
            put[s].push(back);
            counts[s].updated++;
            have.set(keyOf(s, r), back);
          }
          continue;
        }
        let take = false;
        if (s === 'kids' || s === 'skill_overrides' || s === 'prizes') take = newer(r.updated_at, cur.updated_at);
        else if (s === 'spends') take = rank(r) > rank(cur) || (rank(r) === rank(cur) && rank(r) < 2 && newer(r.updated_at, cur.updated_at));
        else if (s === 'sessions') take = !cur.ended_at && !!r.ended_at;
        if (take) {
          put[s].push(r);
          counts[s].updated++;
          have.set(keyOf(s, r), r);
        } else {
          counts[s].same++;
        }
      }
    }
    return { put, counts };
  }

  return { APP, FORMAT, STORES, build, fileName, validate, planMerge };
})();
