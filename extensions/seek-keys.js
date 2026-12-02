// @name Seek Shortcuts
// @description Alt+Left / Alt+Right jump back or forward 10 seconds. Alt+Shift jumps 30.
// @author Zest
// @icon ⌨️
// @tags Playback, Keyboard
(async function ZestSeekKeys() {
  const P = await Zest.ready;
  const typing = (e) => e.target instanceof Element && e.target.closest("input, textarea, [contenteditable=true]");
  window.addEventListener("keydown", (e) => {
    if (!e.altKey || e.ctrlKey || typing(e) || (e.code !== "ArrowLeft" && e.code !== "ArrowRight")) return;
    e.preventDefault();
    e.stopPropagation();
    const secs = e.shiftKey ? 30 : 10;
    P.PlayerAPI.seekBy((e.code === "ArrowRight" ? 1 : -1) * secs * 1000);
  }, true);
})();
