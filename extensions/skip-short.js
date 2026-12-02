// @name Skip Short Tracks
// @description Skips skits, intros and interludes shorter than 45 seconds.
// @author Zest
// @icon ⏭️
// @tags Playback, Filters
(async function ZestSkipShort() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;
  const MIN_MS = 45_000;
  let lastSkipped = null;
  const check = () => {
    const s = player.getState();
    const item = s && s.item;
    if (!item || item.type !== "track" || s.isPaused || item.uri === lastSkipped) return;
    if (s.duration > 0 && s.duration < MIN_MS && (s.nextItems || []).length > 0) {
      lastSkipped = item.uri;
      Zest.log("skip-short: skipping", item.name, Math.round(s.duration / 1000) + "s");
      player.skipToNext();
    }
  };
  player.getEvents().addListener("update", check);
  check();
})();
