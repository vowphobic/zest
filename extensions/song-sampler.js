// @name Song Sampler
// @description Ctrl+Alt+P turns on sampler mode: plays 30 seconds of each song (from its middle) and moves on. Great for checking out a new playlist fast.
// @author Zest
// @icon 🎧
// @tags Playback, Discovery
(async function ZestSongSampler() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;
  const SAMPLE_MS = 30_000;
  let on = false, uri = null, startedAt = 0, timer = null;

  function tick() {
    const s = player.getState();
    const item = s && s.item;
    if (!item || s.isPaused) return;
    if (item.uri !== uri) {
      uri = item.uri;
      startedAt = Date.now();
      // jump to the middle-ish of the song, where the good part usually is
      if (s.duration > SAMPLE_MS * 2) player.seekTo(Math.round(s.duration * 0.4));
      return;
    }
    if (Date.now() - startedAt >= SAMPLE_MS) { uri = null; player.skipToNext(); }
  }

  window.addEventListener("keydown", (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || e.code !== "KeyP") return;
    e.preventDefault();
    e.stopPropagation();
    on = !on;
    clearInterval(timer);
    uri = null;
    if (on) timer = setInterval(tick, 500);
    Zest.toast(on ? "Sampler on: 30 seconds of each song" : "Sampler off");
  }, true);
})();
