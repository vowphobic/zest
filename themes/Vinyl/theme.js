// Vinyl theme: tells the CSS whether music is playing, so the record only spins then.
(async function VinylTheme() {
  const P = await Zest.ready;
  const player = P.PlayerAPI;
  const update = () => {
    const s = player.getState();
    document.documentElement.classList.toggle("zest-playing", !!(s && s.item && !s.isPaused));
  };
  player.getEvents().addListener("update", update);
  update();
})();
