// @name Cover Mode
// @description Full-window view of the song that's playing, with big album art and controls. Top-bar button or Ctrl+Alt+F.
// @author Zest
// @icon 🖼️
// @tags Now Playing, Look
(async function ZestCoverMode() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;

  const style = document.createElement("style");
  style.textContent = `
  #zest-cover{position:fixed;inset:0;z-index:9998;display:flex;align-items:center;justify-content:center;overflow:hidden;background:#000;color:#fff;font-family:inherit}
  #zest-cover .zc-bg{position:absolute;inset:-10%;background-size:cover;background-position:center;filter:blur(60px) brightness(.45) saturate(1.3);transition:background-image .4s}
  #zest-cover .zc-in{position:relative;display:flex;align-items:center;gap:48px;padding:48px;max-width:1200px;width:100%}
  #zest-cover img{width:min(52vh,42vw);aspect-ratio:1;border-radius:8px;box-shadow:0 24px 64px rgba(0,0,0,.6);object-fit:cover;flex:0 0 auto}
  #zest-cover .zc-text{min-width:0;flex:1}
  #zest-cover .zc-title{font-size:clamp(28px,5vw,64px);font-weight:900;line-height:1.05;margin:0 0 12px;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
  #zest-cover .zc-artist{font-size:clamp(16px,2vw,24px);opacity:.85;margin-bottom:6px}
  #zest-cover .zc-album{font-size:15px;opacity:.6;margin-bottom:32px}
  #zest-cover .zc-bar{height:4px;border-radius:2px;background:rgba(255,255,255,.25);overflow:hidden}
  #zest-cover .zc-bar i{display:block;height:100%;width:0;background:#fff}
  #zest-cover .zc-time{display:flex;justify-content:space-between;font-size:12px;opacity:.7;margin-top:6px}
  #zest-cover .zc-ctl{display:flex;align-items:center;gap:20px;margin-top:20px}
  #zest-cover .zc-ctl button{border:0;background:none;color:#fff;cursor:pointer;opacity:.85;padding:6px}
  #zest-cover .zc-ctl button:hover{opacity:1;transform:scale(1.06)}
  #zest-cover .zc-ctl .zc-play{width:56px;height:56px;border-radius:50%;background:#fff;color:#000;opacity:1;display:flex;align-items:center;justify-content:center}
  #zest-cover .zc-ctl svg{width:24px;height:24px;fill:currentColor}
  #zest-cover .zc-close{position:absolute;top:20px;right:24px;border:0;background:rgba(0,0,0,.35);color:#fff;width:36px;height:36px;border-radius:50%;cursor:pointer;font-size:18px}`;
  document.head.appendChild(style);

  const ICON = {
    prev: '<svg viewBox="0 0 16 16"><path d="M2 2h2v12H2zM14 2v12L5 8z"/></svg>',
    next: '<svg viewBox="0 0 16 16"><path d="M12 2h2v12h-2zM2 2v12l9-6z"/></svg>',
    play: '<svg viewBox="0 0 16 16"><path d="M4 2v12l10-6z"/></svg>',
    pause: '<svg viewBox="0 0 16 16"><path d="M3 2h4v12H3zm6 0h4v12H9z"/></svg>',
    cover: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1 1h6v2H3v4H1zm8 0h6v6h-2V3H9zM1 9h2v4h4v2H1zm12 0h2v6H9v-2h4z"/></svg>',
  };

  let view = null;
  let timer = null;
  const $ = (sel) => view.querySelector(sel);
  const mmss = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };

  function render() {
    if (!view) return;
    const s = player.getState();
    const item = s && s.item;
    if (!item) return;
    const imgs = item.images || [];
    const src = Zest.imageUrl((imgs.find((i) => i.label === "xlarge") || imgs.find((i) => i.label === "large") || imgs[0] || {}).url);
    if ($("img").src !== src) { $("img").src = src; $(".zc-bg").style.backgroundImage = "url(" + JSON.stringify(src) + ")"; }
    $(".zc-title").textContent = item.name || "";
    $(".zc-artist").textContent = (item.artists || []).map((a) => a.name).join(", ");
    $(".zc-album").textContent = (item.album && item.album.name) || "";
    $(".zc-play").innerHTML = s.isPaused ? ICON.play : ICON.pause;
    $(".zc-play").setAttribute("aria-label", s.isPaused ? "Play" : "Pause");
    tick();
  }

  function tick() {
    if (!view) return;
    const s = player.getState();
    if (!s) return;
    const pos = s.isPaused ? s.positionAsOfTimestamp : s.positionAsOfTimestamp + (Date.now() - s.timestamp) * (s.speed || 1);
    const p = Math.min(pos, s.duration || 0);
    $(".zc-bar i").style.width = (s.duration ? (p / s.duration) * 100 : 0) + "%";
    $(".zc-now").textContent = mmss(p);
    $(".zc-len").textContent = mmss(s.duration || 0);
  }

  function close() {
    if (!view) return;
    view.remove();
    view = null;
    clearInterval(timer);
  }

  function open() {
    if (view) return close();
    view = document.createElement("div");
    view.id = "zest-cover";
    view.setAttribute("role", "dialog");
    view.setAttribute("aria-label", "Cover Mode");
    view.innerHTML = `<div class="zc-bg"></div>
      <button class="zc-close" aria-label="Close">✕</button>
      <div class="zc-in"><img alt="">
        <div class="zc-text"><div class="zc-title"></div><div class="zc-artist"></div><div class="zc-album"></div>
          <div class="zc-bar"><i></i></div><div class="zc-time"><span class="zc-now"></span><span class="zc-len"></span></div>
          <div class="zc-ctl"><button class="zc-prev" aria-label="Previous">${ICON.prev}</button><button class="zc-play"></button><button class="zc-next" aria-label="Next">${ICON.next}</button></div>
        </div></div>`;
    $(".zc-close").onclick = close;
    $(".zc-prev").onclick = () => player.skipToPrevious();
    $(".zc-next").onclick = () => player.skipToNext();
    $(".zc-play").onclick = () => (player.getState().isPaused ? player.resume() : player.pause());
    document.body.appendChild(view);
    render();
    timer = setInterval(tick, 500);
  }

  player.getEvents().addListener("update", render);
  window.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && view) { e.stopPropagation(); close(); return; }
    if (e.ctrlKey && e.altKey && !e.shiftKey && e.code === "KeyF") { e.preventDefault(); e.stopPropagation(); open(); }
  }, true);
  Zest.topbar.add({ id: "zest-cover-btn", title: "Cover Mode (Ctrl+Alt+F)", svg: ICON.cover, onClick: open });
  Zest.CoverMode = { open, close };
})();
