// @name Volume Wheel
// @description Scroll your mouse wheel anywhere on the bottom player bar to change the volume.
// @author Zest
// @icon 🖱️
// @tags Volume
(async function ZestVolumeWheel() {
  const P = await Zest.ready;
  const playback = P.PlaybackAPI;
  const STEP = 0.05;
  document.addEventListener("wheel", async (e) => {
    const bar = e.target instanceof Element && e.target.closest('[data-testid="now-playing-bar"], footer');
    if (!bar || e.deltaY === 0) return;
    e.preventDefault();
    const current = await playback.getVolume();
    const next = Math.min(1, Math.max(0, current + (e.deltaY < 0 ? STEP : -STEP)));
    playback.setVolume(next);
  }, { passive: false });
})();
