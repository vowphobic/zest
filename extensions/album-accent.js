// @name Album Colors
// @description Changes Spotify's accent color and adds a soft glow to match the cover of the song that's playing. Works with any theme.
// @author Zest
// @icon 🎨
// @tags Look, Colors
(async function ZestAlbumColors() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;
  const style = document.createElement("style");
  style.id = "zest-album-colors";
  let lastUrl = "";

  // Pick the most colorful pixel cluster from a tiny copy of the cover.
  function pickColor(img) {
    const c = document.createElement("canvas");
    c.width = c.height = 24;
    const ctx = c.getContext("2d", { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, 24, 24);
    const d = ctx.getImageData(0, 0, 24, 24).data;
    const buckets = new Map();
    for (let i = 0; i < d.length; i += 4) {
      const [r, gr, b] = [d[i], d[i + 1], d[i + 2]];
      const max = Math.max(r, gr, b), min = Math.min(r, gr, b);
      const sat = max ? (max - min) / max : 0;
      if (max < 50 || sat < 0.25) continue; // skip near-black and greys
      const key = (r >> 5) + "," + (gr >> 5) + "," + (b >> 5);
      const e = buckets.get(key) || { n: 0, r: 0, g: 0, b: 0, s: 0 };
      e.n++; e.r += r; e.g += gr; e.b += b; e.s += sat;
      buckets.set(key, e);
    }
    let best = null;
    for (const e of buckets.values()) { const score = e.n * (e.s / e.n); if (!best || score > best.score) best = { ...e, score }; }
    if (!best) return null;
    let [r, g, b] = [best.r / best.n, best.g / best.n, best.b / best.n];
    // brighten dark picks so text/icons on top stay readable
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (lum < 0.45) { const k = 0.45 / Math.max(lum, 0.05); [r, g, b] = [r, g, b].map((x) => Math.min(255, x * k)); }
    return [r, g, b].map(Math.round);
  }

  async function update() {
    const item = player.getState()?.item;
    const imgs = (item && item.images) || [];
    const url = Zest.imageUrl((imgs.find((i) => i.label === "small") || imgs[0] || {}).url);
    if (!url || url === lastUrl) return;
    lastUrl = url;
    try {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = url;
      await img.decode();
      if (url !== lastUrl) return;
      const rgb = pickColor(img);
      if (!rgb) { style.textContent = ""; return; }
      const [r, g, b] = rgb, hex = "#" + rgb.map((x) => x.toString(16).padStart(2, "0")).join("");
      const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
      style.textContent = `html.encore-dark-theme,html.encore-dark-theme .encore-base-set{--essential-bright-accent:${hex};--text-bright-accent:${hex};--essential-positive:${hex};--text-positive:${hex}}
html.encore-dark-theme .encore-bright-accent-set{--background-base:${hex};--background-highlight:${hex};--background-press:${hex};--text-base:${lum > 0.5 ? "#000" : "#fff"};--essential-base:${lum > 0.5 ? "#000" : "#fff"}}
.Root__main-view{background-image:radial-gradient(ellipse at top, rgba(${r},${g},${b},.18), transparent 60%)}`;
      document.head.appendChild(style); // keep it after any theme
    } catch (err) {
      console.warn("[zest] album-colors", err);
    }
  }

  player.getEvents().addListener("update", update);
  update();
})();
