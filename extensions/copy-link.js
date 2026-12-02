// @name Copy Song Link
// @description Press Ctrl+Alt+C to copy a share link for the song that's playing.
// @author Zest
// @icon 🔗
// @tags Keyboard, Sharing
(async function ZestCopyLink() {
  const P = await Zest.ready;
  const typing = (e) => e.target instanceof Element && e.target.closest("input, textarea, [contenteditable=true]");
  window.addEventListener("keydown", async (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || e.code !== "KeyC" || typing(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const item = P.PlayerAPI.getState()?.item;
    const parts = item && item.uri && item.uri.split(":"); // spotify:track:<id>
    if (!parts || parts.length !== 3 || item.isLocal) return Zest.toast("No song to copy");
    const link = "https://open.spotify.com/" + parts[1] + "/" + parts[2];
    try {
      if (P.ClipboardAPI) await P.ClipboardAPI.copy(link);
      else await navigator.clipboard.writeText(link);
      Zest.toast("Link copied: " + item.name);
    } catch (err) {
      Zest.toast("Couldn't copy the link");
      console.error("[zest] copy-link", err);
    }
  }, true);
})();
