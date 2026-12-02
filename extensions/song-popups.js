// @name Song Pop-ups
// @description Shows a small card with the cover, title and artist whenever the song changes.
// @author Zest
// @icon 🔔
// @tags Now Playing, Notifications
(async function ZestSongPopups() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;

  const style = document.createElement("style");
  style.textContent = `
  #zest-popup{position:fixed;right:24px;bottom:104px;z-index:9999;display:flex;align-items:center;gap:12px;max-width:340px;padding:10px 16px 10px 10px;
    border-radius:8px;background:var(--background-elevated-highlight,#2a2a2a);color:var(--text-base,#fff);box-shadow:0 8px 24px rgba(0,0,0,.5);
    opacity:0;transform:translateY(12px);transition:opacity .25s,transform .25s;pointer-events:none;font-family:inherit}
  #zest-popup.show{opacity:1;transform:none}
  #zest-popup img{width:48px;height:48px;border-radius:4px;object-fit:cover;flex:0 0 auto}
  #zest-popup b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #zest-popup span{display:block;font-size:12px;color:var(--text-subdued,#b3b3b3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  #zest-popup div{min-width:0}`;
  document.head.appendChild(style);

  const box = document.createElement("div");
  box.id = "zest-popup";
  box.setAttribute("aria-live", "polite");
  const img = document.createElement("img");
  img.alt = "";
  const text = document.createElement("div");
  const title = document.createElement("b");
  const artist = document.createElement("span");
  text.append(title, artist);
  box.append(img, text);
  document.body.appendChild(box);

  const toUrl = (u) => (u && u.startsWith("spotify:image:") ? "https://i.scdn.co/image/" + u.slice(14) : u || "");
  let lastUri = (player.getState() && player.getState().item && player.getState().item.uri) || null;
  let hideTimer;
  player.getEvents().addListener("update", () => {
    const item = player.getState() && player.getState().item;
    if (!item || item.uri === lastUri) return;
    lastUri = item.uri;
    const images = item.images || [];
    img.src = toUrl((images.find((i) => i.label === "standard") || images[0] || {}).url);
    title.textContent = item.name || "";
    artist.textContent = (item.artists || []).map((a) => a.name).join(", ");
    box.classList.add("show");
    clearTimeout(hideTimer);
    hideTimer = setTimeout(() => box.classList.remove("show"), 4000);
  });
})();
