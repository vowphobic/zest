// @name Lyrics Subtitles
// @description Shows the current lyric line as a subtitle just above the player bar, like captions on a video.
// @author Zest
// @icon 💬
// @tags Lyrics
(async function ZestLyricsSubtitles() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;

  const style = document.createElement("style");
  style.textContent = `
  #zest-subs{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:9990;max-width:min(720px,70vw);padding:8px 16px;border-radius:10px;
    background:rgba(0,0,0,.62);color:#fff;font-family:inherit;font-weight:700;font-size:17px;line-height:1.35;text-align:center;pointer-events:none;
    backdrop-filter:blur(8px);opacity:0;transition:opacity .25s}
  #zest-subs.show{opacity:1}
  #zest-lyrics ~ #zest-subs, body:has(#zest-lyrics) #zest-subs, body:has(#zest-cover) #zest-subs{display:none}`;
  document.head.appendChild(style);

  const box = document.createElement("div");
  box.id = "zest-subs";
  box.setAttribute("aria-live", "polite");
  document.body.appendChild(box);

  let data = null, uri = null, shown = -2;
  async function load() {
    const item = player.getState()?.item;
    if (!item || item.uri === uri) return;
    uri = item.uri; data = null; shown = -2;
    box.classList.remove("show");
    const got = await Zest.getLyrics(item);
    if (uri === item.uri) data = got && got.synced ? got : null;
  }

  setInterval(() => {
    if (!data) return;
    const pos = Zest.position() + 150;
    let i = -1;
    for (let k = 0; k < data.lines.length; k++) { if (data.lines[k].start <= pos) i = k; else break; }
    if (i === shown) return;
    shown = i;
    const text = i >= 0 ? data.lines[i].text : "";
    if (!text || /^[♪♫\s]*$/.test(text)) { box.classList.remove("show"); return; }
    box.textContent = text;
    box.classList.add("show");
  }, 100);

  player.getEvents().addListener("update", load);
  load();
})();
