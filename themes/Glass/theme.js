// Glass theme: keeps --zest-cover pointed at the current song's album art.
(async function GlassTheme() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;
  let last = "";
  const update = () => {
    if (document.documentElement.getAttribute("data-zest-theme") !== "glass") return;
    const imgs = player.getState()?.item?.images || [];
    const url = Zest.imageUrl((imgs.find((i) => i.label === "large") || imgs.find((i) => i.label === "standard") || imgs[0] || {}).url);
    if (!url || url === last) return;
    last = url;
    // preload so the backdrop swaps without flashing
    const img = new Image();
    img.onload = () => document.documentElement.style.setProperty("--zest-cover", "url(" + JSON.stringify(url) + ")");
    img.src = url;
  };
  player.getEvents().addListener("update", update);
  update();
  // re-check when the theme is switched back on without a reload
  new MutationObserver(() => { last = ""; update(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-zest-theme"] });
})();
