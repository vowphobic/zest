// @name Top Bar Clock
// @description Shows the time in Spotify's top bar. Click it to see the date.
// @author Zest
// @icon 🕒
// @tags Top bar
(function ZestClock() {
  const fmt = () => new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const spec = Zest.topbar.add({
    id: "zest-clock", title: "Clock", svg: fmt(), wide: true,
    onClick: () => Zest.toast(new Date().toLocaleDateString([], { weekday: "long", month: "long", day: "numeric", year: "numeric" })),
  });
  setInterval(() => {
    const t = fmt();
    if (spec.svg !== t) { spec.svg = t; Zest.topbar.update("zest-clock"); }
  }, 5000);
})();
