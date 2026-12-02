// @name Sleep Fade
// @description Ctrl+Alt+T cycles a sleep timer: 15, 30, 60 min, off. The music fades out slowly, then pauses.
// @author Zest
// @icon 🌙
// @tags Playback, Timer
(async function ZestSleepFade() {
  const P = await Zest.ready;
  const STEPS = [0, 15, 30, 60]; // minutes, 0 = off
  const FADE_MS = 30_000;
  let step = 0, timer = null, fading = null, restoreVolume = null;

  async function stop() {
    clearTimeout(timer); clearInterval(fading); timer = fading = null;
    if (restoreVolume !== null) { await P.PlaybackAPI.setVolume(restoreVolume); restoreVolume = null; }
  }

  async function fadeOut() {
    const start = (restoreVolume = await P.PlaybackAPI.getVolume());
    const t0 = Date.now();
    fading = setInterval(async () => {
      const k = Math.min(1, (Date.now() - t0) / FADE_MS);
      await P.PlaybackAPI.setVolume(start * (1 - k));
      if (k >= 1) {
        clearInterval(fading); fading = null;
        await P.PlayerAPI.pause();
        await P.PlaybackAPI.setVolume(start); // back to normal for next time
        restoreVolume = null; step = 0;
        Zest.toast("Sleep timer finished. Good night.");
      }
    }, 500);
  }

  window.addEventListener("keydown", async (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || e.code !== "KeyT") return;
    e.preventDefault();
    e.stopPropagation();
    await stop();
    step = (step + 1) % STEPS.length;
    const min = STEPS[step];
    if (!min) return Zest.toast("Sleep timer off");
    timer = setTimeout(fadeOut, min * 60000 - FADE_MS);
    const at = new Date(Date.now() + min * 60000).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    Zest.toast("Sleep timer: " + min + " min (music stops at " + at + "). Press again to change.");
  }, true);
})();
