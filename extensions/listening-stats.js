// @name Listening Stats
// @description Counts how long you've listened today and this week. Press Ctrl+Alt+S to see it.
// @author Zest
// @icon 📊
// @tags Stats, Keyboard
(async function ZestListeningStats() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;
  const KEY = "zest:listening-stats";
  const day = (d = new Date()) => d.toLocaleDateString("en-CA"); // local YYYY-MM-DD
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } };
  const save = (s) => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch {} };

  // stats = { "2026-12-01": { ms: 123, songs: 4 }, ... } (kept for 30 days)
  let stats = load();
  let lastUri = null;
  let lastTick = Date.now();
  setInterval(() => {
    const now = Date.now();
    const s = player.getState();
    const today = (stats[day()] ||= { ms: 0, songs: 0 });
    if (s && s.item && !s.isPaused && !s.isBuffering) {
      today.ms += Math.min(now - lastTick, 10_000);
      if (s.item.uri !== lastUri) { lastUri = s.item.uri; today.songs++; }
    }
    lastTick = now;
    for (const k of Object.keys(stats)) if (Date.now() - new Date(k).getTime() > 30 * 864e5) delete stats[k];
    save(stats);
  }, 5000);

  const fmt = (ms) => { const m = Math.round(ms / 60000); return m < 60 ? m + " min" : Math.floor(m / 60) + " h " + (m % 60) + " min"; };
  window.addEventListener("keydown", (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || e.code !== "KeyS") return;
    e.preventDefault();
    e.stopPropagation();
    const t = stats[day()] || { ms: 0, songs: 0 };
    let weekMs = 0;
    for (let i = 0; i < 7; i++) weekMs += (stats[day(new Date(Date.now() - i * 864e5))] || { ms: 0 }).ms;
    Zest.toast("Today: " + fmt(t.ms) + " · " + t.songs + " songs   |   Last 7 days: " + fmt(weekMs), 5000);
  }, true);
})();
