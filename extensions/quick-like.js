// @name Quick Like
// @description Press Alt+L to add or remove the current song from your Liked Songs.
// @author Zest
// @icon 💚
// @tags Library, Keyboard
(async function ZestQuickLike() {
  const P = await Zest.ready;
  const typing = (e) => e.target instanceof Element && e.target.closest("input, textarea, [contenteditable=true]");
  window.addEventListener("keydown", async (e) => {
    if (!e.altKey || e.ctrlKey || e.shiftKey || e.code !== "KeyL" || typing(e)) return;
    e.preventDefault();
    e.stopPropagation();
    const item = P.PlayerAPI.getState()?.item;
    if (!item || !item.uri || item.isLocal) return Zest.toast("Nothing to like right now");
    try {
      const [liked] = await P.LibraryAPI.contains(item.uri);
      if (liked) await P.LibraryAPI.remove({ uris: [item.uri] });
      else await P.LibraryAPI.add({ uris: [item.uri] });
      Zest.toast((liked ? "Removed from" : "Added to") + " Liked Songs: " + item.name);
    } catch (err) {
      Zest.toast("Couldn't update Liked Songs");
      console.error("[zest] quick-like", err);
    }
  }, true);
})();
