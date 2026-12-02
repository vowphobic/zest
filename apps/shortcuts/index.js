// Shortcuts: a custom app in Spicetify's format (a global render() returning a React element).
// Lists the keyboard shortcuts of Zest extensions and marks which ones are installed.
var render = function () {
  var React = Spicetify.React;
  var h = React.createElement;
  var LIST = [
    ["Ctrl+Alt+Z", "Open the Marketplace", null],
    ["Ctrl+Alt+L", "Full-screen lyrics", "zest-lyrics"],
    ["Ctrl+Alt+F", "Cover Mode", "cover-mode"],
    ["Alt+L", "Like / unlike the current song", "quick-like"],
    ["Ctrl+Alt+C", "Copy a link to the current song", "copy-link"],
    ["Ctrl+Alt+S", "Show listening stats", "listening-stats"],
    ["Ctrl+Alt+T", "Sleep timer (15 / 30 / 60 min / off)", "sleep-fade"],
    ["Alt+Left / Alt+Right", "Jump back / forward 10 s (Shift: 30 s)", "seek-keys"],
    ["Ctrl+Alt+A / B / X", "A-B loop: start, end, stop", "ab-loop"],
    ["Ctrl+Alt+. / , / 0", "Playback speed up / down / reset", "playback-speed"],
    ["Ctrl+Alt+P", "Song Sampler on / off", "song-sampler"],
    ["Ctrl+Alt+Q", "Time left and what's up next", "queue-time"],
  ];

  function App() {
    var installed = new Set(Zest.settings.enabledExtensions());
    var _s = React.useState(""), q = _s[0], setQ = _s[1];
    var rows = LIST.filter(function (r) { return !q || (r[0] + " " + r[1]).toLowerCase().indexOf(q.toLowerCase()) >= 0; });
    var cell = { padding: "12px 16px", borderBottom: "1px solid var(--background-tinted-base)" };
    return h("div", { style: { maxWidth: 900, margin: "0 auto", padding: "28px 28px 60px" } },
      h("h1", { style: { fontSize: 36, fontWeight: 900, margin: "0 0 6px" } }, "Keyboard shortcuts"),
      h("p", { style: { color: "var(--text-subdued)", margin: "0 0 20px" } }, "Shortcuts for installed extensions are highlighted. Install the others from the Marketplace."),
      h("input", { value: q, placeholder: "Filter shortcuts", "aria-label": "Filter shortcuts", onChange: function (e) { setQ(e.target.value); },
        style: { width: "100%", maxWidth: 360, height: 40, padding: "0 14px", borderRadius: 999, border: 0, marginBottom: 16, background: "var(--background-tinted-base)", color: "inherit", fontFamily: "inherit", fontSize: 14 } }),
      h("table", { style: { width: "100%", borderCollapse: "collapse", fontSize: 14 } },
        h("tbody", null, rows.map(function (r) {
          var on = !r[2] || installed.has(r[2]);
          return h("tr", { key: r[0], style: { opacity: on ? 1 : 0.45 } },
            h("td", { style: Object.assign({ whiteSpace: "nowrap", width: 1 }, cell) },
              h("kbd", { style: { fontFamily: "Consolas, monospace", fontSize: 13, padding: "4px 8px", borderRadius: 6, background: "var(--background-elevated-highlight)" } }, r[0])),
            h("td", { style: cell }, r[1]),
            h("td", { style: Object.assign({ textAlign: "right", color: on ? "var(--essential-bright-accent)" : "var(--text-subdued)", fontWeight: 700, fontSize: 12 }, cell) },
              on ? "Ready" : "Not installed"));
        }))));
  }
  return h(App);
};
