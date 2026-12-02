// @name A-B Loop
// @description Loop part of a song: Ctrl+Alt+A marks the start, Ctrl+Alt+B marks the end, Ctrl+Alt+X stops looping.
// @author Zest
// @icon 🔁
// @tags Playback, Keyboard
(async function ZestABLoop() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;
  let a = null, b = null, uri = null, timer = null;
  const mmss = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  const clear = (msg) => { a = b = uri = null; clearInterval(timer); timer = null; if (msg) Zest.toast(msg); };

  function watch() {
    clearInterval(timer);
    timer = setInterval(() => {
      const s = player.getState();
      if (!s || !s.item || s.item.uri !== uri) return clear("A-B loop off (song changed)");
      if (!s.isPaused && Zest.position() >= b) player.seekTo(a);
    }, 200);
  }

  window.addEventListener("keydown", (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || !["KeyA", "KeyB", "KeyX"].includes(e.code)) return;
    e.preventDefault();
    e.stopPropagation();
    const item = player.getState()?.item;
    if (!item) return;
    if (e.code === "KeyX") return clear("A-B loop off");
    const pos = Zest.position();
    if (e.code === "KeyA") {
      clear();
      a = pos; uri = item.uri;
      return Zest.toast("Loop start set at " + mmss(a) + ". Now press Ctrl+Alt+B at the end point.");
    }
    if (a === null || uri !== item.uri) return Zest.toast("Press Ctrl+Alt+A first to mark where the loop starts");
    if (pos <= a + 500) return Zest.toast("The end point has to be after " + mmss(a));
    b = pos;
    player.seekTo(a);
    watch();
    Zest.toast("Looping " + mmss(a) + " to " + mmss(b) + ". Ctrl+Alt+X to stop.");
  }, true);
})();
