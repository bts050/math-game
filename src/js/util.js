// util.js: small helpers shared by every other file.
// All source files share one global namespace, MG, and are concatenated in the
// order listed in tools/build.js. This file must come first.
var MG = globalThis.MG || (globalThis.MG = {});

MG.util = (() => {
  // Random UUID made on the device. crypto.randomUUID only exists on secure
  // origins (https or localhost), so fall back to getRandomValues, which works
  // on plain http too (testing on a tablet over home Wi-Fi).
  function uuid() {
    const c = globalThis.crypto;
    if (c && typeof c.randomUUID === 'function') return c.randomUUID();
    const b = new Uint8Array(16);
    c.getRandomValues(b);
    b[6] = (b[6] & 0x0f) | 0x40; // version 4
    b[8] = (b[8] & 0x3f) | 0x80; // variant
    const h = Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
    return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
  }

  function nowIso() {
    return new Date().toISOString();
  }

  function escapeHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
    })[ch]);
  }

  function daysBetween(isoA, isoB) {
    return Math.floor((new Date(isoB) - new Date(isoA)) / 86400000);
  }

  // "20 Dec 2026" in the device's own language.
  function formatDate(iso) {
    if (!iso) return '';
    try {
      return new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) {
      return iso.slice(0, 10);
    }
  }

  // Random helpers for problem templates. `rng` defaults to Math.random; tests
  // can pass their own.
  function randInt(min, max, rng = Math.random) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function pick(list, rng = Math.random) {
    return list[Math.floor(rng() * list.length)];
  }

  function shuffle(list, rng = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Draws "5/9" in already-escaped html as a stacked fraction.
  function fractions(html) {
    return String(html).replace(/\b(\d+)\/(\d+)\b/g, (m, n, d) => `<span class="frac" role="img" aria-label="${n} over ${d}"><span class="frac-n">${n}</span><span class="frac-d">${d}</span></span>`);
  }

  // Numbers of 5 or more digits are shown with commas (72,000), as in the book;
  // anything else (text, shorter numbers) is returned as it is.
  const bigNum = (v) => (/^\d{5,}$/.test(String(v)) ? Number(v).toLocaleString('en-US') : v);

  return { uuid, nowIso, escapeHtml, daysBetween, formatDate, randInt, pick, shuffle, fractions, bigNum };
})();
