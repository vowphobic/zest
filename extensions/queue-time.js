// @name Queue Time
// @description Ctrl+Alt+Q shows what's coming up next and how long until the current song ends.
// @author Zest
// @icon ⏱️
// @tags Queue, Keyboard
(async function ZestQueueTime() {
  const P = await Zest.ready;
  const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
  window.addEventListener("keydown", (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || e.code !== "KeyQ") return;
    e.preventDefault();
    e.stopPropagation();
    const s = P.PlayerAPI.getState();
    if (!s || !s.item) return Zest.toast("Nothing playing");
    const left = (s.duration || 0) - Zest.position();
    const next = (s.nextItems || []).filter((i) => i && i.name).slice(0, 3)
      .map((i) => i.name + ((i.artists || [])[0] ? " (" + i.artists[0].name + ")" : ""));
    Zest.toast(mmss(left) + " left in this song" + (next.length ? "   |   Up next: " + next.join(", ") : ""), 6000);
  }, true);
})();
