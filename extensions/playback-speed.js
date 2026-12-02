// @name Playback Speed
// @description Ctrl+Alt+. speeds up, Ctrl+Alt+, slows down, Ctrl+Alt+0 resets (0.5x to 3x). Spotify may only allow it on podcasts.
// @author Zest
// @icon ⏩
// @tags Playback, Keyboard
(async function ZestPlaybackSpeed() {
  const P = await Zest.ready;
  const SPEEDS = [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2, 2.5, 3];
  window.addEventListener("keydown", async (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || !["Period", "Comma", "Digit0"].includes(e.code)) return;
    e.preventDefault();
    e.stopPropagation();
    const now = P.PlayerAPI.getState()?.speed || 1;
    let i = SPEEDS.findIndex((s) => Math.abs(s - now) < 0.01);
    if (i < 0) i = 2;
    const next = e.code === "Digit0" ? 1 : SPEEDS[Math.max(0, Math.min(SPEEDS.length - 1, i + (e.code === "Period" ? 1 : -1)))];
    try {
      await P.PlayerAPI.setSpeed(next);
      setTimeout(() => {
        const got = P.PlayerAPI.getState()?.speed || 1;
        Zest.toast(Math.abs(got - next) < 0.01 ? "Speed " + next + "x" : "Spotify doesn't allow speed changes on this track");
      }, 400);
    } catch {
      Zest.toast("Spotify doesn't allow speed changes on this track");
    }
  }, true);
})();
