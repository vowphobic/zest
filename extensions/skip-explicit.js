// @name Skip Explicit
// @description Automatically skips any song marked explicit (E).
// @author Zest
// @icon 🚫
// @tags Playback, Filters
(async function ZestSkipExplicit() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;
  let lastSkipped = null;
  const check = () => {
    const s = player.getState();
    const item = s && s.item;
    if (!item || item.uri === lastSkipped) return;
    const explicit = item.isExplicit === true || (item.metadata && item.metadata.is_explicit === "true");
    if (explicit && !s.isPaused) {
      lastSkipped = item.uri;
      Zest.log("skip-explicit: skipping", item.name);
      player.skipToNext();
    }
  };
  player.getEvents().addListener("update", check);
  check();
})();
