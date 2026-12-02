// Zest's Spicetify compatibility layer.
// Builds a window.Spicetify object with the same shape as Spicetify's API, backed
// by Zest and Spotify's own internals, so extensions/themes/apps written for
// Spicetify can run on Zest. Loaded right after loader.js.
(function () {
  const Z = window.Zest;
  if (!Z || window.Spicetify) return;
  const S = (window.Spicetify = {});
  const log = (...a) => console.log("%c[zest:spicetify]", "color:#9be15d", ...a);

  // ------------------------------------------------------------ events
  function once() {
    const cbs = []; let fired = false, arg;
    return { on(cb) { if (fired) { try { cb(arg); } catch (e) { console.error(e); } } else cbs.push(cb); }, fire(a) { fired = true; arg = a; for (const cb of cbs.splice(0)) { try { cb(a); } catch (e) { console.error(e); } } } };
  }
  S.Events = { platformLoaded: once(), webpackLoaded: once() };

  // ------------------------------------------------------------ simple pieces
  S.Config = { version: "zest-" + Z.version, current_theme: "", color_scheme: "", extensions: [], custom_apps: [], check_spicetify_update: false };
  S.LocalStorage = {
    get: (k) => localStorage.getItem(k),
    set: (k, v) => localStorage.setItem(k, v),
    remove: (k) => localStorage.removeItem(k),
    clear: () => { for (const k of Object.keys(localStorage)) if (!k.startsWith("zest:")) localStorage.removeItem(k); },
  };
  S.showNotification = (text, isError = false, msTimeout = 3000) => Z.toast(typeof text === "string" ? text : (text && text.textContent) || String(text), msTimeout);
  S.Snackbar = {
    enqueueSnackbar: (msg, opts) => S.showNotification(typeof msg === "string" ? msg : "", opts && opts.variant === "error"),
    enqueueCustomSnackbar: () => {},
    closeSnackbar: () => {},
  };
  S.AppTitle = { get: async () => document.title, set: async (t) => { document.title = t; return { clear() {} }; }, reset: async () => {}, sub: () => ({ cancel() {} }) };
  S.Locale = {
    getLocale: () => (Z.Platform.Session && Z.Platform.Session.locale) || navigator.language,
    getSmartlingLocale: () => (Z.Platform.Session && Z.Platform.Session.locale) || navigator.language,
    getUrlLocale: () => ((Z.Platform.Session && Z.Platform.Session.locale) || "en").split("-")[0],
    get: (key) => { const t = Z.Platform.Translations; return (t && t[key]) || key; },
    getDictionary: () => Z.Platform.Translations || {},
  };
  S.getFontStyle = () => "";
  S.getAudioData = async () => { throw new Error("Audio analysis isn't available (Spotify removed it from its public API)."); };
  S.test = () => true;

  // ------------------------------------------------------------ icons
  // Simple 16x16 path markup, same idea as Spicetify.SVGIcons (drawn for Zest).
  const P = (d) => `<path d="${d}"/>`;
  const ICONS = {
    play: P("M4 2v12l10-6z"), pause: P("M3 2h4v12H3zm6 0h4v12H9z"),
    "skip-forward": P("M12 2h2v12h-2zM2 2v12l9-6z"), "skip-back": P("M2 2h2v12H2zM14 2v12L5 8z"),
    "skip-forward15": P("M8 2a6 6 0 1 0 6 6h-1.5A4.5 4.5 0 1 1 8 3.5V6l3.5-3L8 0z"), "skip-back15": P("M8 2a6 6 0 1 1-6 6h1.5A4.5 4.5 0 1 0 8 3.5V6L4.5 3 8 0z"),
    heart: P("M8 14.5 1.8 8.4A3.8 3.8 0 0 1 8 3.6a3.8 3.8 0 0 1 6.2 4.8zM8 12.4l4.9-4.9A2.3 2.3 0 0 0 9.7 4.3L8 6 6.3 4.3a2.3 2.3 0 0 0-3.2 3.2z"),
    "heart-active": P("M8 14.5 1.8 8.4A3.8 3.8 0 0 1 8 3.6a3.8 3.8 0 0 1 6.2 4.8z"),
    check: P("M13.5 3.5 6 11 2.5 7.5l-1 1L6 13l8.5-8.5z"), "check-alt-fill": P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm-1 10.4L3.8 8.2l1-1L7 9.4l4.2-4.2 1 1z"),
    x: P("M3 2 2 3l5 5-5 5 1 1 5-5 5 5 1-1-5-5 5-5-1-1-5 5z"), plus2px: P("M7 2h2v5h5v2H9v5H7V9H2V7h5z"), "plus-alt": P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm.75 3.5v2.75h2.75v1.5H8.75v2.75h-1.5V8.75H4.5v-1.5h2.75V4.5z"),
    minus: P("M2 7h12v2H2z"), more: P("M3 6.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3zm5 0a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"),
    search: P("M7 1.5a5.5 5.5 0 1 0 3.4 9.83l3.13 3.14 1.06-1.06-3.13-3.13A5.5 5.5 0 0 0 7 1.5zM3 7a4 4 0 1 1 8 0 4 4 0 0 1-8 0z"),
    "search-active": P("M7 1.5a5.5 5.5 0 1 0 3.4 9.83l3.13 3.14 1.06-1.06-3.13-3.13A5.5 5.5 0 0 0 7 1.5z"),
    "chevron-left": P("M10.5 2 4.5 8l6 6 1-1-5-5 5-5z"), "chevron-right": P("M5.5 2l6 6-6 6-1-1 5-5-5-5z"),
    edit: P("M11.8 1.2 14.8 4.2 5 14H2v-3zm0 2L4 11v1.5h1.5l7.8-7.8z"), copy: P("M5 1h9v10h-2V3H5zM2 5h8v10H2zm1.5 1.5v7h5v-7z"),
    download: P("M7.25 1h1.5v8.2l2.7-2.7 1.05 1.05L8 12.06 3.5 7.55 4.55 6.5l2.7 2.7zM2 13.5h12V15H2z"), downloaded: P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm-.75 3h1.5v4.4l1.7-1.7 1.05 1.05L8 11.3 4.5 7.75 5.55 6.7l1.7 1.7z"),
    "external-link": P("M9 1h6v6h-1.5V3.56L8.03 9.03 6.97 7.97 12.44 2.5H9zM2 4h5v1.5H3.5v7h7V9H12v5H2z"),
    playlist: P("M2 3h9v1.5H2zm0 4h9v1.5H2zm0 4h5v1.5H2zm11-8v7.3A2.5 2.5 0 1 0 14.5 12V5H16V3z"), "playlist-folder": P("M1 3h5l1.5 2H15v8H1z"),
    album: P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm0 4.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5z"), artist: P("M8 1.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zM2 15c0-3.3 2.7-5 6-5s6 1.7 6 5z"),
    podcasts: P("M8 1a5 5 0 0 0-5 5h1.5a3.5 3.5 0 0 1 7 0H13a5 5 0 0 0-5-5zm0 3a2 2 0 0 0-2 2v3a2 2 0 0 0 4 0V6a2 2 0 0 0-2-2zM7.25 12.5h1.5V15h-1.5z"),
    library: P("M2 1h1.5v14H2zm3.5 0H7v14H5.5zM9 1.8l1.4-.5 4.6 13.2-1.4.5z"), home: P("M8 1 1 7v8h5v-5h4v5h5V7z"),
    queue: P("M2 2h12v1.5H2zm0 4h12v1.5H2zm0 4h7v1.5H2zm9-1v5l4-2.5z"), lyrics: P("M2 2h12v9H6l-4 3zm2 3v1.5h8V5zm0 2.5V9h5V7.5z"),
    repeat: P("M3 4h9V2l3 3-3 3V5.5H4.5v3H3zm10 4v3.5H4V14l-3-3 3-3v2h8V8z"), "repeat-once": P("M3 4h9V2l3 3-3 3V5.5H4.5v3H3zm10 4v3.5H4V14l-3-3 3-3v2h8V8zM7.5 7h1.5v4H7.5z"),
    shuffle: P("M11 2l3 2.5L11 7V5.5H9.4L4.6 11H2V9.5h2l4.8-5.5H11zM2 4.5h2.6l1.6 1.8-1 1.1L4 6H2zm9 6.5V9.5l3 2.5-3 2.5V12.5H9.4l-1.6-1.8 1-1.1 1.3 1.4z"),
    volume: P("M9 1.5v13L4.5 11H1V5h3.5zM11 5a4 4 0 0 1 0 6l-1-1a2.6 2.6 0 0 0 0-4zm2-2.5a7 7 0 0 1 0 11l-1-1a5.6 5.6 0 0 0 0-9z"),
    "volume-off": P("M9 1.5v13L4.5 11H1V5h3.5zm2.5 4 1.5 1.5 1.5-1.5 1 1L14 8l1.5 1.5-1 1L13 9l-1.5 1.5-1-1L12 8l-1.5-1.5z"),
    "volume-one-wave": P("M9 1.5v13L4.5 11H1V5h3.5zM11 5a4 4 0 0 1 0 6l-1-1a2.6 2.6 0 0 0 0-4z"), "volume-two-wave": P("M9 1.5v13L4.5 11H1V5h3.5zM11 5a4 4 0 0 1 0 6l-1-1a2.6 2.6 0 0 0 0-4zm2-2.5a7 7 0 0 1 0 11l-1-1a5.6 5.6 0 0 0 0-9z"),
    fullscreen: P("M1 1h5v1.5H2.5V6H1zm9 0h5v5h-1.5V2.5H10zM1 10h1.5v3.5H6V15H1zm12.5 0H15v5h-5v-1.5h3.5z"), minimize: P("M2 9h5v5H5.5v-2.4l-3 3-1-1 3-3H2zm7-7h1.5v2.4l3-3 1 1-3 3H14V7H9z"),
    menu: P("M1 3h14v1.5H1zm0 4.25h14v1.5H1zm0 4.25h14V13H1z"), "grid-view": P("M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z"), "list-view": P("M1 2h14v1.5H1zm0 5.25h14v1.5H1zm0 5.25h14V14H1z"),
    clock: P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm.75 3v3.7l2.6 2.6-1.05 1.05-3.05-3.05V4z"), block: P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zM3.5 8a4.5 4.5 0 0 1 7.1-3.7l-6.3 6.3A4.5 4.5 0 0 1 3.5 8zm1.9 3.7 6.3-6.3a4.5 4.5 0 0 1-6.3 6.3z"),
    "exclamation-circle": P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm-.75 3h1.5v5h-1.5zm0 6.5h1.5V12h-1.5z"), locked: P("M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm1.5 0h5V5a2.5 2.5 0 0 0-5 0z"),
    "locked-active": P("M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7zm1.5 0h5V5a2.5 2.5 0 0 0-5 0z"), offline: P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm-1 4h2v4h2l-3 3-3-3h2z"),
    speaker: P("M4 1h8v14H4zm4 6.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM8 3a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"), computer: P("M1 2h14v9H1zm1.5 1.5v6h11v-6zM5 13h6v1.5H5z"),
    laptop: P("M2.5 3h11v7.5h-11zM1 12h14v1.5H1z"), phone: P("M4 1h8v14H4zm1.5 1.5v9h5v-9z"), tablet: P("M2 1h12v14H2zm1.5 1.5v9.5h9V2.5z"),
    gears: P("M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.9 1h2.2l.4 1.9 1.3.6 1.7-1 1.5 1.5-1 1.7.6 1.3 1.9.4v2.2l-1.9.4-.6 1.3 1 1.7-1.5 1.5-1.7-1-1.3.6-.4 1.9H6.9l-.4-1.9-1.3-.6-1.7 1-1.5-1.5 1-1.7-.6-1.3L.5 9.1V6.9l1.9-.4.6-1.3-1-1.7 1.5-1.5 1.7 1 1.3-.6z"),
    "chart-up": P("M1 13h14v1.5H1zm1-2.5 4-4 3 3L14 4.5l1 1-6 6-3-3-3 3z"), "chart-down": P("M1 13h14v1.5H1zm1-9.5 1-1 3 3 3-3 6 6-1 1-5-5-3 3z"),
    star: P("M8 1l2.1 4.6 5 .5-3.8 3.4 1.1 5L8 12l-4.4 2.5 1.1-5L.9 6.1l5-.5z"), "star-alt": P("M8 1l2.1 4.6 5 .5-3.8 3.4 1.1 5L8 12l-4.4 2.5 1.1-5L.9 6.1l5-.5z"),
    visualizer: P("M2 9h2v5H2zm3-4h2v9H5zm3 2h2v7H8zm3-5h2v12h-2z"), subtitles: P("M1 3h14v10H1zm2 4v1.5h5V7zm6 0v1.5h4V7zm-6 3v1.5h3V10zm4 0v1.5h6V10z"),
    voice: P("M8 1a2.5 2.5 0 0 0-2.5 2.5v4a2.5 2.5 0 0 0 5 0v-4A2.5 2.5 0 0 0 8 1zm-4.5 6.5h1.3a3.2 3.2 0 0 0 6.4 0h1.3a4.5 4.5 0 0 1-3.8 4.45V14H10v1.25H6V14h1.4v-2.05A4.5 4.5 0 0 1 3.5 7.5z"),
    spotify: P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1zm3.2 10.1a.5.5 0 0 1-.7.2C8.6 10.1 6.2 9.9 3.4 10.5a.5.5 0 1 1-.2-1c3-.7 5.7-.4 7.8.9.3.2.3.5.2.7zm.9-2.1a.6.6 0 0 1-.9.2C9 7.8 5.8 7.4 3.3 8.2a.6.6 0 1 1-.4-1.2c2.9-.9 6.4-.5 8.9 1 .3.2.4.6.3 1zm.1-2.2C9.6 5.2 5.4 5.1 3 5.8a.7.7 0 1 1-.4-1.4c2.8-.8 7.4-.7 10.3 1a.7.7 0 1 1-.7 1.4z"),
    follow: P("M6 1.5a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM1 14c0-3 2.2-4.5 5-4.5S11 11 11 14zM12.25 5h1.5v1.75h1.75v1.5h-1.75V10h-1.5V8.25H10.5v-1.5h1.75z"),
    collaborative: P("M5 2a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zm6 0a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5zM0 13c0-2.5 2-4 5-4s5 1.5 5 4zm9.5-3.8c.5-.1 1-.2 1.5-.2 3 0 5 1.5 5 4h-4.6c-.2-1.5-.9-2.8-1.9-3.8z"),
    location: P("M8 1a5 5 0 0 0-5 5c0 3.5 5 9 5 9s5-5.5 5-9a5 5 0 0 0-5-5zm0 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"), ticket: P("M1 4h14v2.5a1.5 1.5 0 0 0 0 3V12H1V9.5a1.5 1.5 0 0 0 0-3z"),
    watch: P("M5 1h6l.5 3A5 5 0 0 1 11.5 12L11 15H5l-.5-3a5 5 0 0 1 0-8z"), car: P("M3 3h10l2 5v5h-2v-1.5H3V13H1V8zm1 1.5L2.8 7.5h10.4L12 4.5z"),
    gamepad: P("M4 4h8a4 4 0 0 1 0 8 3 3 0 0 1-2.5-1.3h-3A3 3 0 0 1 4 12a4 4 0 0 1 0-8zm-.5 3v1.25H2.25v1.5H3.5V11H5V9.75h1.25v-1.5H5V7zm8 0a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"),
    brightness: P("M8 4a4 4 0 1 1 0 8 4 4 0 0 1 0-8zM7.25 0h1.5v2.5h-1.5zm0 13.5h1.5V16h-1.5zM0 7.25h2.5v1.5H0zm13.5 0H16v1.5h-2.5z"), projector: P("M1 5h14v7H1zm9 1.5a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"),
    enhance: P("M8 1l1.5 3.5L13 6l-3.5 1.5L8 11 6.5 7.5 3 6l3.5-1.5zm4.5 7.5.75 1.75L15 11l-1.75.75-.75 1.75-.75-1.75L10 11l1.75-.75z"),
    "new-spotify-connect": P("M2 3h12v8H2zm4 9.5h4V14H6z"), "chromecast-disconnected": P("M1 3h14v10H9.5v-1.5H13.5v-7h-11V7H1zm0 5.5a6.5 6.5 0 0 1 6.5 6.5H6A5 5 0 0 0 1 10zm0 3a3.5 3.5 0 0 1 3.5 3.5H1z"),
    soundbetter: P("M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1z"), twitter: P("M1 2h4l3 4 3-4h3l-4.6 5.4L15 14h-4l-3.3-4.4L4 14H1l5.2-6z"),
    facebook: P("M9 15V9h2l.4-2.5H9V5c0-.7.3-1.2 1.3-1.2h1.2V1.6A15 15 0 0 0 9.8 1.5C8 1.5 6.5 2.6 6.5 4.6v1.9h-2V9h2v6z"),
    instagram: P("M4.5 1h7A3.5 3.5 0 0 1 15 4.5v7a3.5 3.5 0 0 1-3.5 3.5h-7A3.5 3.5 0 0 1 1 11.5v-7A3.5 3.5 0 0 1 4.5 1zM8 4.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7zM12 3a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"),
  };
  // unknown icon names still get something sensible instead of breaking
  S.SVGIcons = new Proxy(ICONS, { get: (t, k) => (typeof k === "string" ? t[k] || ICONS.more : t[k]) });
  const iconSvg = (icon, size = 16) => {
    if (!icon) return "";
    if (typeof icon !== "string") return "";
    if (/^\s*<svg/i.test(icon)) return icon;
    const inner = /^\s*</.test(icon) ? icon : ICONS[icon] || ICONS.more;
    return `<svg role="img" width="${size}" height="${size}" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${inner}</svg>`;
  };

  // ------------------------------------------------------------ URI
  const TYPES = ["album", "artist", "track", "playlist", "episode", "show", "user", "collection", "folder", "local", "genre", "station", "search",
    "application", "concert", "image", "radio", "playlist-v2", "audiobook", "chapter", "merch", "prerelease", "socialsession", "starred", "app", "lyrics"];
  class URI {
    constructor(type, props = {}) { this.type = type; Object.assign(this, props); }
    static from(v) {
      if (v instanceof URI) return v;
      if (typeof v !== "string") return null;
      let s = v.trim();
      const url = s.match(/^https?:\/\/(?:open|play)\.spotify\.com\/(?:intl-[\w-]+\/)?(.+?)(?:\?.*)?$/);
      if (url) s = "spotify:" + url[1].split("/").join(":");
      if (!s.startsWith("spotify:")) return null;
      const p = s.split(":").slice(1);
      if (p[0] === "user" && p[2] === "collection") return new URI("collection", { username: p[1], category: p[3] });
      if (p[0] === "user" && p[2] === "playlist") return new URI("playlist", { id: p[3], username: p[1] });
      if (p[0] === "user") return new URI("user", { username: p[1] });
      if (p[0] === "local") return new URI("local", { artist: p[1], album: p[2], track: p[3], duration: Number(p[4]) });
      return new URI(p[0], { id: p[1], _rest: p.slice(2) });
    }
    static fromString(s) { const u = URI.from(s); if (!u) throw new TypeError("Not a Spotify URI: " + s); return u; }
    static isSameIdentity(a, b) { const x = URI.from(a), y = URI.from(b); return !!x && !!y && x.toURI() === y.toURI(); }
    static idToHex(id) { return id; }
    static hexToId(hex) { return hex; }
    toURI() {
      if (this.type === "collection") return "spotify:user:" + this.username + ":collection" + (this.category ? ":" + this.category : "");
      if (this.type === "user") return "spotify:user:" + this.username;
      if (this.type === "local") return ["spotify:local", this.artist, this.album, this.track, this.duration].join(":");
      return "spotify:" + this.type + ":" + this.id + (this._rest && this._rest.length ? ":" + this._rest.join(":") : "");
    }
    toString() { return this.toURI(); }
    toURLPath(open) { const path = this.toURI().split(":").slice(1).join("/"); return open ? "/" + path : path; }
    toURL(origin = "https://open.spotify.com") { return origin + "/" + this.toURLPath(); }
    toOpenURL() { return this.toURL(); }
    toPlayURL() { return this.toURL("https://play.spotify.com"); }
    getPath() { return "/" + this.toURLPath(); }
  }
  URI.Type = {};
  for (const t of TYPES) {
    const key = t.toUpperCase().replace(/-/g, "_");
    URI.Type[key] = t;
    const fn = "is" + t.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("");
    URI[fn] = (v) => { const u = URI.from(v); return !!u && u.type === t; };
  }
  URI.isPlaylistV1OrV2 = (v) => { const u = URI.from(v); return !!u && (u.type === "playlist" || u.type === "playlist-v2"); };
  for (const t of TYPES) URI[t + "URI"] = (id) => new URI(t, { id });
  S.URI = URI;

  // ------------------------------------------------------------ keyboard
  const KEYS = { BACKSPACE: "Backspace", TAB: "Tab", ENTER: "Enter", SHIFT: "Shift", CTRL: "Control", ALT: "Alt", CAPS: "CapsLock", ESCAPE: "Escape", SPACE: " ",
    PAGE_UP: "PageUp", PAGE_DOWN: "PageDown", END: "End", HOME: "Home", ARROW_LEFT: "ArrowLeft", ARROW_UP: "ArrowUp", ARROW_RIGHT: "ArrowRight", ARROW_DOWN: "ArrowDown",
    INSERT: "Insert", DELETE: "Delete" };
  for (let i = 0; i < 26; i++) KEYS[String.fromCharCode(65 + i)] = String.fromCharCode(97 + i);
  for (let i = 0; i < 10; i++) KEYS[String(i)] = String(i);
  for (let i = 1; i <= 12; i++) KEYS["F" + i] = "F" + i;
  const shortcuts = [];
  const parseKeys = (k) => {
    if (typeof k === "object" && k) return { key: String(k.key || "").toLowerCase(), ctrl: !!k.ctrl, shift: !!k.shift, alt: !!k.alt, meta: !!k.meta };
    const parts = String(k).toLowerCase().split("+").map((x) => x.trim());
    const o = { key: parts[parts.length - 1], ctrl: false, shift: false, alt: false, meta: false };
    for (const p of parts.slice(0, -1)) { if (p === "ctrl" || p === "control" || p === "mod") o.ctrl = true; else if (p === "shift") o.shift = true; else if (p === "alt" || p === "option") o.alt = true; else if (p === "meta" || p === "cmd" || p === "command") o.meta = true; }
    return o;
  };
  window.addEventListener("keydown", (e) => {
    if (e.target instanceof Element && e.target.closest("input, textarea, [contenteditable=true]")) return;
    for (const s of shortcuts) {
      const k = s.keys;
      if (e.key.toLowerCase() === k.key && e.ctrlKey === k.ctrl && e.shiftKey === k.shift && e.altKey === k.alt && e.metaKey === k.meta) {
        e.preventDefault();
        try { s.cb(e); } catch (err) { console.error(err); }
      }
    }
  });
  S.Keyboard = {
    KEYS,
    registerShortcut(keys, cb) { shortcuts.push({ keys: parseKeys(keys), cb }); },
    registerIsolatedShortcut(keys, cb) { shortcuts.push({ keys: parseKeys(keys), cb }); },
    registerImportantShortcut(keys, cb) { shortcuts.push({ keys: parseKeys(keys), cb }); },
    _deregisterShortcut(keys) { const k = parseKeys(keys); for (let i = shortcuts.length - 1; i >= 0; i--) if (JSON.stringify(shortcuts[i].keys) === JSON.stringify(k)) shortcuts.splice(i, 1); },
    deregisterImportantShortcut(keys) { S.Keyboard._deregisterShortcut(keys); },
    changeShortcut(oldKeys, newKeys) { const k = parseKeys(oldKeys); const s = shortcuts.find((x) => JSON.stringify(x.keys) === JSON.stringify(k)); if (s) s.keys = parseKeys(newKeys); },
  };
  S.Mousetrap = Object.assign(function Mousetrap() { return S.Mousetrap; }, {
    bind(combo, cb) { for (const c of [].concat(combo)) S.Keyboard.registerShortcut(c, cb); return S.Mousetrap; },
    unbind(combo) { for (const c of [].concat(combo)) S.Keyboard._deregisterShortcut(c); return S.Mousetrap; },
    trigger() {}, reset() { shortcuts.length = 0; },
  });

  // ------------------------------------------------------------ Player
  const listeners = { songchange: new Set(), onplaypause: new Set(), onprogress: new Set(), appchange: new Set() };
  const Player = {
    origin: null,
    get data() { const s = Z.Platform.PlayerAPI && Z.Platform.PlayerAPI.getState(); return s ? { ...s, track: s.item, position: s.positionAsOfTimestamp } : null; },
    addEventListener(type, cb) { (listeners[type] ||= new Set()).add(cb); },
    removeEventListener(type, cb) { listeners[type] && listeners[type].delete(cb); },
    dispatchEvent(ev) { for (const cb of listeners[ev.type] || []) cb(ev); },
    play: () => Z.Platform.PlayerAPI.resume(),
    pause: () => Z.Platform.PlayerAPI.pause(),
    togglePlay: () => (Player.isPlaying() ? Player.pause() : Player.play()),
    isPlaying: () => { const s = Player.data; return !!(s && s.item && !s.isPaused); },
    next: () => Z.Platform.PlayerAPI.skipToNext(),
    back: () => Z.Platform.PlayerAPI.skipToPrevious(),
    seek: (p) => { const d = Player.getDuration(); return Z.Platform.PlayerAPI.seekTo(p <= 1 && p >= 0 && !Number.isInteger(p) ? p * d : p); },
    skipForward: (ms = 15000) => Z.Platform.PlayerAPI.seekBy(ms),
    skipBack: (ms = 15000) => Z.Platform.PlayerAPI.seekBy(-ms),
    getProgress: () => Z.position(),
    getProgressPercent: () => { const d = Player.getDuration(); return d ? Z.position() / d : 0; },
    getDuration: () => (Player.data && Player.data.duration) || 0,
    getVolume: () => Player._volume,
    _volume: 0,
    setVolume: (v) => Z.Platform.PlaybackAPI.setVolume(v),
    increaseVolume: () => Z.Platform.PlaybackAPI.raiseVolume(),
    decreaseVolume: () => Z.Platform.PlaybackAPI.lowerVolume(),
    getMute: () => Player._volume === 0,
    setMute: (m) => { if (m) { Player._unmute = Player._volume || 0.5; Z.Platform.PlaybackAPI.setVolume(0); } else Z.Platform.PlaybackAPI.setVolume(Player._unmute || 0.5); },
    toggleMute: () => Player.setMute(!Player.getMute()),
    getShuffle: () => !!(Player.data && Player.data.shuffle),
    setShuffle: (b) => Z.Platform.PlayerAPI.setShuffle(!!b),
    toggleShuffle: () => Player.setShuffle(!Player.getShuffle()),
    getRepeat: () => (Player.data && Player.data.repeat) || 0,
    setRepeat: (r) => Z.Platform.PlayerAPI.setRepeat(r),
    toggleRepeat: () => Player.setRepeat((Player.getRepeat() + 1) % 3),
    getHeart: () => { const u = Player.data && Player.data.item && Player.data.item.uri; return !!(u && Z.Platform.LibraryAPI && Z.Platform.LibraryAPI.containsSync && Z.Platform.LibraryAPI.containsSync(u)); },
    setHeart: async (b) => { const u = Player.data && Player.data.item && Player.data.item.uri; if (!u) return; b ? await Z.Platform.LibraryAPI.add({ uris: [u] }) : await Z.Platform.LibraryAPI.remove({ uris: [u] }); },
    toggleHeart: async () => { const u = Player.data && Player.data.item && Player.data.item.uri; if (!u) return; const [has] = await Z.Platform.LibraryAPI.contains(u); return Player.setHeart(!has); },
    playUri: (uri, context = {}, options = {}) => Z.Platform.PlayerAPI.play({ uri, ...context }, {}, options),
    formatTime: (ms) => { const s = Math.floor((ms || 0) / 1000); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); },
    getRepeatState: () => Player.getRepeat(),
  };
  S.Player = Player;

  // ------------------------------------------------------------ Cosmos / GraphQL
  const token = () => { try { return Z.Platform.AuthorizationAPI.getState().token.accessToken; } catch { return ""; } };
  async function request(method, url, body, headers = {}) {
    let u = String(url);
    if (u.startsWith("sp://")) throw new Error("sp:// endpoints don't exist in this Spotify version: " + u);
    if (u.startsWith("wg://")) u = "https://spclient.wg.spotify.com/" + u.slice(5);
    if (u.startsWith("hm://")) u = "https://spclient.wg.spotify.com/" + u.slice(5);
    const h = { ...headers };
    if (/^https:\/\/([\w-]+\.)*spotify\.com\//.test(u) && !h.Authorization) h.Authorization = "Bearer " + token();
    const init = { method, headers: h };
    if (body !== undefined && body !== null && method !== "GET" && method !== "HEAD") {
      if (typeof body === "string" || body instanceof FormData || body instanceof Blob || body instanceof URLSearchParams) init.body = body;
      else { init.body = JSON.stringify(body); h["Content-Type"] ||= "application/json"; }
    } else if (body && method === "GET") {
      const q = new URLSearchParams(body).toString();
      if (q) u += (u.includes("?") ? "&" : "?") + q;
    }
    const res = await fetch(u, init);
    const text = await res.text();
    let data; try { data = text ? JSON.parse(text) : {}; } catch { data = text; }
    if (!res.ok) { const err = new Error("Request failed: " + res.status + " " + u); err.status = res.status; err.body = data; throw err; }
    return data;
  }
  S.CosmosAsync = {
    request: (method, url, body, headers) => request(String(method).toUpperCase(), url, body, headers),
    resolve: (method, url, body, headers) => request(String(method).toUpperCase(), url, body, headers).then((b) => ({ body: b, status: 200, headers: {} })),
    get: (u, b, h) => request("GET", u, b, h), head: (u, h) => request("HEAD", u, null, h), del: (u, b, h) => request("DELETE", u, b, h),
    post: (u, b, h) => request("POST", u, b, h), put: (u, b, h) => request("PUT", u, b, h), patch: (u, b, h) => request("PATCH", u, b, h),
    sub: () => ({ cancel() {} }), postSub: () => ({ cancel() {} }),
  };
  S.Cosmos = S.CosmosAsync;
  S.GraphQL = {
    get Definitions() { return globalThis.__zest_gql || {}; },
    Request: (def, vars, ctx) => Z.Platform.GraphQLLoader(def, vars || {}, ctx || {}),
    Handler: () => S.GraphQL.Request,
    get QueryDefinitions() { return globalThis.__zest_gql || {}; },
    get MutationDefinitions() { return globalThis.__zest_gql || {}; },
  };

  // ------------------------------------------------------------ color extractor
  S.colorExtractor = async (uri) => {
    const s = Player.data;
    const item = s && s.item;
    let url = "";
    if (item && (!uri || item.uri === uri || (item.album && item.album.uri === uri))) url = Z.imageUrl(((item.images || []).find((i) => i.label === "small") || (item.images || [])[0] || {}).url);
    if (!url && typeof uri === "string" && uri.startsWith("spotify:image:")) url = Z.imageUrl(uri);
    const fallback = { DARK_VIBRANT: "#1f1f1f", DESATURATED: "#535353", LIGHT_VIBRANT: "#b3b3b3", PROMINENT: "#535353", VIBRANT: "#1ed760", VIBRANT_NON_ALARMING: "#1ed760", undefined: "#535353" };
    if (!url) return fallback;
    try {
      const img = new Image(); img.crossOrigin = "anonymous"; img.src = url; await img.decode();
      const c = document.createElement("canvas"); c.width = c.height = 16;
      const g = c.getContext("2d", { willReadFrequently: true }); g.drawImage(img, 0, 0, 16, 16);
      const d = g.getImageData(0, 0, 16, 16).data;
      let best = [30, 215, 96], bestSat = -1, sum = [0, 0, 0];
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], gg = d[i + 1], b = d[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), sat = mx ? (mx - mn) / mx : 0;
        sum[0] += r; sum[1] += gg; sum[2] += b;
        if (sat * (mx / 255) > bestSat) { bestSat = sat * (mx / 255); best = [r, gg, b]; }
      }
      const n = d.length / 4, avg = sum.map((x) => x / n);
      const hx = (rgb, k = 1) => "#" + rgb.map((x) => Math.max(0, Math.min(255, Math.round(x * k))).toString(16).padStart(2, "0")).join("");
      return { VIBRANT: hx(best), VIBRANT_NON_ALARMING: hx(best), DARK_VIBRANT: hx(best, 0.45), LIGHT_VIBRANT: hx(best.map((x) => x + (255 - x) * 0.5)), PROMINENT: hx(avg), DESATURATED: hx(avg.map((x) => x * 0.6 + 50)), undefined: hx(avg) };
    } catch { return fallback; }
  };

  // ------------------------------------------------------------ UI helpers
  const style = document.createElement("style");
  style.textContent = `
  .zs-modal-bg{position:fixed;inset:0;z-index:10050;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.65)}
  .zs-modal{width:min(520px,92vw);max-height:86vh;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:var(--background-elevated-base,#282828);color:var(--text-base,#fff);box-shadow:0 16px 48px rgba(0,0,0,.6);font-family:inherit}
  .zs-modal.large{width:min(1000px,94vw)}
  .zs-modal header{display:flex;align-items:center;gap:12px;padding:20px 24px 12px}
  .zs-modal h1{flex:1;margin:0;font-size:22px;font-weight:800}
  .zs-modal header button{border:0;background:none;color:var(--text-subdued,#b3b3b3);font-size:20px;cursor:pointer}
  .zs-modal .zs-modal-body{padding:0 24px 24px;overflow:auto}
  .zs-pb{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;border:0;border-radius:50%;background:none;color:var(--text-subdued,#b3b3b3);cursor:pointer}
  .zs-pb:hover{color:var(--text-base,#fff)}
  .zs-pb.active{color:var(--essential-bright-accent,#1ed760)}
  .zs-pb[disabled]{opacity:.4;cursor:default}
  .zs-ctx-item{display:flex;align-items:center;gap:12px;width:100%;padding:12px 12px 12px 12px;border:0;border-radius:2px;background:none;color:var(--text-base,#fff);font-family:inherit;font-size:14px;text-align:left;cursor:pointer}
  .zs-ctx-item:hover{background:var(--background-tinted-highlight,#ffffff24)}
  .zs-ctx-item svg{flex:0 0 auto;color:var(--text-subdued,#b3b3b3)}
  .zs-ctx-sub{position:relative}
  .zs-ctx-sub > ul{display:none;position:absolute;top:0;right:100%;min-width:200px;margin:0;padding:4px;list-style:none;border-radius:4px;background:var(--background-elevated-highlight,#3e3e3e);box-shadow:0 16px 24px rgba(0,0,0,.3)}
  .zs-ctx-sub:hover > ul{display:block}`;
  (document.head || document.documentElement).appendChild(style);

  function renderContent(target, content) {
    if (content == null) return;
    if (typeof content === "string") { target.innerHTML = content; return; }
    if (content instanceof Node) { target.appendChild(content); return; }
    if (S.ReactDOM && S.React && S.React.isValidElement(content)) {
      const root = S.ReactDOM.createRoot ? S.ReactDOM.createRoot(target) : null;
      if (root) { root.render(content); target._zsRoot = root; } else S.ReactDOM.render(content, target);
    }
  }

  let modalEl = null;
  S.PopupModal = {
    display({ title = "", content = "", isLarge = false } = {}) {
      S.PopupModal.hide();
      modalEl = document.createElement("div");
      modalEl.className = "zs-modal-bg";
      modalEl.innerHTML = `<div class="zs-modal${isLarge ? " large" : ""}" role="dialog" aria-modal="true"><header><h1></h1><button aria-label="Close">✕</button></header><div class="zs-modal-body"></div></div>`;
      modalEl.querySelector("h1").textContent = title;
      modalEl.querySelector("header button").onclick = () => S.PopupModal.hide();
      modalEl.addEventListener("mousedown", (e) => { if (e.target === modalEl) S.PopupModal.hide(); });
      renderContent(modalEl.querySelector(".zs-modal-body"), content);
      document.body.appendChild(modalEl);
    },
    hide() {
      if (!modalEl) return;
      const body = modalEl.querySelector(".zs-modal-body");
      if (body && body._zsRoot) try { body._zsRoot.unmount(); } catch {}
      modalEl.remove(); modalEl = null;
    },
  };
  window.addEventListener("keydown", (e) => { if (e.key === "Escape" && modalEl) { e.stopPropagation(); S.PopupModal.hide(); } }, true);

  // ------------------------------------------------------------ Topbar buttons
  let tbCount = 0;
  S.Topbar = {
    Button: class {
      constructor(label, icon, onClick, disabled = false, isRight = false) {
        this._id = "zs-topbar-" + ++tbCount;
        this._label = label; this._icon = icon; this._onClick = onClick; this._disabled = disabled;
        this.element = null;
        this._spec = Z.topbar.add({ id: this._id, title: label, svg: iconSvg(icon), onClick: () => { if (!this._disabled && this._onClick) this._onClick(this); } });
        const grab = () => { this.element = document.getElementById(this._id); if (!this.element) setTimeout(grab, 300); };
        grab();
      }
      get label() { return this._label; } set label(v) { this._label = v; const e = document.getElementById(this._id); if (e) { e.title = v; e.setAttribute("aria-label", v); } }
      get icon() { return this._icon; } set icon(v) { this._icon = v; this._spec.svg = iconSvg(v); Z.topbar.update(this._id); }
      get onClick() { return this._onClick; } set onClick(f) { this._onClick = f; }
      get disabled() { return this._disabled; } set disabled(v) { this._disabled = !!v; const e = document.getElementById(this._id); if (e) e.style.opacity = v ? ".4" : ""; }
      register() { this.disabled = false; } deregister() { const e = document.getElementById(this._id); if (e) e.remove(); Z.topbar._buttons = Z.topbar._buttons.filter((b) => b.id !== this._id); }
    },
  };

  // ------------------------------------------------------------ Playbar buttons / widgets
  const playbarButtons = new Set(), playbarWidgets = new Set();
  function attachPlaybar() {
    const bar = document.querySelector('aside[data-testid="now-playing-bar"]');
    if (!bar) return;
    const right = bar.querySelector('[data-testid="volume-bar"]');
    const rightBox = right ? right.closest("div").parentElement : bar.lastElementChild && bar.lastElementChild.lastElementChild;
    const widgetHost = bar.querySelector('[data-testid="now-playing-widget-v2"], [data-testid="now-playing-widget"]');
    for (const b of playbarButtons) if (b._el && !b._el.isConnected && rightBox) rightBox.insertBefore(b._el, rightBox.firstChild);
    for (const w of playbarWidgets) if (w._el && !w._el.isConnected && widgetHost) widgetHost.appendChild(w._el);
  }
  let pbQueued = false;
  new MutationObserver(() => {
    if (pbQueued || !(playbarButtons.size || playbarWidgets.size)) return;
    pbQueued = true;
    requestAnimationFrame(() => { pbQueued = false; attachPlaybar(); });
  }).observe(document.documentElement, { childList: true, subtree: true });
  class PlaybarItem {
    constructor(set, label, icon, onClick = () => {}, disabled = false, active = false, registerOnCreate = true) {
      this._set = set; this._label = label; this._icon = icon; this.onClick = onClick; this._disabled = disabled; this._active = active;
      this._el = document.createElement("button");
      this._el.className = "zs-pb";
      this._el.addEventListener("click", () => { if (!this._disabled) this.onClick(this); });
      this._sync();
      if (registerOnCreate) this.register();
    }
    _sync() { this._el.title = this._label; this._el.setAttribute("aria-label", this._label); this._el.innerHTML = iconSvg(this._icon); this._el.disabled = !!this._disabled; this._el.classList.toggle("active", !!this._active); }
    get label() { return this._label; } set label(v) { this._label = v; this._sync(); }
    get icon() { return this._icon; } set icon(v) { this._icon = v; this._sync(); }
    get active() { return this._active; } set active(v) { this._active = v; this._sync(); }
    get disabled() { return this._disabled; } set disabled(v) { this._disabled = v; this._sync(); }
    register() { this._set.add(this); attachPlaybar(); }
    deregister() { this._set.delete(this); this._el.remove(); }
  }
  S.Playbar = {
    Button: class extends PlaybarItem { constructor(...a) { super(playbarButtons, ...a); } },
    Widget: class extends PlaybarItem { constructor(...a) { super(playbarWidgets, ...a); } },
  };

  // ------------------------------------------------------------ right-click menus
  // Spotify draws its own menus with React. We find out what was right-clicked
  // (via links / spotify: URIs in the page), then add our items to the menu it opens.
  const ctxItems = new Set();
  let ctxTarget = { uris: [], uids: [], contextUri: undefined };
  const URI_RX = /spotify:(?:track|album|artist|playlist|show|episode|user|collection|folder|local|audiobook|playlist-v2)(?::[\w%.+-]+)+/;
  // Spotify's React components carry the item's URI in their props; read it from the
  // React fiber attached to the DOM node (most reliable way to know what was clicked).
  function reactUri(el) {
    const seen = new Set();
    const pick = (p) => {
      if (!p || typeof p !== "object" || seen.has(p)) return null;
      seen.add(p);
      for (const k of ["uri", "itemUri", "trackUri", "entityUri"]) if (typeof p[k] === "string" && URI_RX.test(p[k])) return p[k].match(URI_RX)[0];
      if (Array.isArray(p.uris) && typeof p.uris[0] === "string") return p.uris[0];
      for (const k of ["item", "track", "entity", "data", "playlist", "album", "artist", "episode", "show"]) { const v = p[k]; if (v && typeof v === "object" && typeof v.uri === "string" && URI_RX.test(v.uri)) return v.uri; }
      return null;
    };
    for (let e = el, d = 0; e && e !== document.body && d < 12; e = e.parentElement, d++) {
      const fk = Object.keys(e).find((k) => k.startsWith("__reactFiber$"));
      if (!fk) continue;
      for (let f = e[fk], n = 0; f && n < 25; f = f.return, n++) { const u = pick(f.memoizedProps); if (u) return u; }
    }
    return null;
  }
  function urisFor(el) {
    const viaReact = reactUri(el);
    if (viaReact) return [viaReact];
    for (let e = el, depth = 0; e && e !== document.body && depth < 14; e = e.parentElement, depth++) {
      for (const a of e.attributes || []) { const m = a.value && a.value.match(URI_RX); if (m) return [m[0]]; }
      const link = e.matches && e.matches("a[href]") ? e : depth < 9 && e.querySelector ? e.querySelector('a[href^="/track/"], a[href^="/album/"], a[href^="/playlist/"], a[href^="/artist/"], a[href^="/episode/"], a[href^="/show/"]') : null;
      if (link) { const u = URI.from("https://open.spotify.com" + link.getAttribute("href")); if (u) return [u.toURI()]; }
    }
    if (el.closest && el.closest('aside[data-testid="now-playing-bar"]')) { const it = Player.data && Player.data.item; if (it) return [it.uri]; }
    return [];
  }
  document.addEventListener("contextmenu", (e) => {
    const uris = urisFor(e.target);
    const path = location.pathname.split("/").filter(Boolean);
    const ctx = path.length >= 2 ? URI.from("https://open.spotify.com/" + path.slice(0, 2).join("/")) : null;
    ctxTarget = { uris, uids: [], contextUri: ctx ? ctx.toURI() : undefined };
  }, true);
  // profile menu (Spicetify.Menu) opens from the avatar button
  let profileMenuOpen = false;
  document.addEventListener("click", (e) => { if (e.target.closest && e.target.closest('[data-testid="user-widget-link"]')) { profileMenuOpen = true; setTimeout(() => (profileMenuOpen = false), 800); } }, true);

  function closeMenus() { document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })); document.body.click(); }
  function makeCtxButton(item, run) {
    const li = document.createElement("li");
    li.setAttribute("role", "presentation");
    li.className = "zs-ctx-li";
    const b = document.createElement("button");
    b.className = "zs-ctx-item";
    b.setAttribute("role", "menuitem");
    b.innerHTML = (item.icon ? iconSvg(item.icon) : "") + "<span></span>";
    b.querySelector("span").textContent = item.name;
    if (item.disabled) b.disabled = true;
    b.addEventListener("click", (ev) => { ev.stopPropagation(); closeMenus(); try { run(); } catch (err) { console.error(err); } });
    li.appendChild(b);
    return li;
  }
  // Make an item that looks like Spotify's own: clone one of its menu items as a template.
  function nativeItem(menu, item, run) {
    const tpl = menu.querySelector(':scope > [role="menuitem"], :scope > li, [role="menuitem"]');
    if (!tpl || tpl.tagName === "LI" || tpl.closest("li")) return makeCtxButton(item, run);
    const el = tpl.cloneNode(true);
    el.removeAttribute("id");
    el.setAttribute("role", "menuitem");
    el.setAttribute("tabindex", "-1");
    el.removeAttribute("aria-checked");
    const label = el.querySelector("span");
    if (label) label.textContent = item.name;
    const svg = el.querySelector("svg");
    if (svg) { if (item.icon) svg.outerHTML = iconSvg(item.icon); else svg.style.visibility = "hidden"; }
    if (item.disabled) el.setAttribute("aria-disabled", "true");
    el.addEventListener("click", (ev) => { ev.stopPropagation(); ev.preventDefault(); closeMenus(); try { run(); } catch (err) { console.error(err); } });
    el.classList.add("zs-ctx-native");
    return el;
  }
  function fillMenu(menu) {
    if (menu.dataset.zsFilled) return;
    menu.dataset.zsFilled = "1";
    const list = menu.matches("ul") ? menu : menu.querySelector("ul") || (menu.matches('[role="menu"]') ? menu : null);
    if (!list) return;
    const add = (item, run) => list.appendChild(list.tagName === "UL" ? makeCtxButton(item, run) : nativeItem(list, item, run));
    if (profileMenuOpen && menuItems.size) {
      for (const it of menuItems) add({ name: it.name + (it.isEnabled ? "  ✓" : ""), icon: it.icon }, () => it.onClick(it));
      return;
    }
    const { uris, uids, contextUri } = ctxTarget;
    if (!uris.length) return;
    for (const it of ctxItems) {
      let ok = true;
      try { ok = it.shouldAdd(uris, uids, contextUri); } catch { ok = false; }
      if (!ok) continue;
      if (it instanceof ContextSubMenu) {
        // sub-menus become a small popup list of their items
        add({ name: it.name + "  ›", icon: it.icon }, () => {
          const subs = [...it.items].filter((sub) => { try { return sub.shouldAdd(uris, uids, contextUri); } catch { return false; } });
          const box = document.createElement("div");
          for (const sub of subs) box.appendChild(makeCtxButton(sub, () => { S.PopupModal.hide(); sub.onClick(uris, uids, contextUri); }));
          S.PopupModal.display({ title: it.name, content: box });
        });
      } else add(it, () => it.onClick(uris, uids, contextUri));
    }
  }
  new MutationObserver((muts) => {
    if (!ctxItems.size && !menuItems.size) return;
    for (const m of muts) for (const n of m.addedNodes) {
      if (!(n instanceof Element)) continue;
      const menu = n.matches('[role="menu"]') ? n : n.querySelector('[role="menu"]');
      if (menu) setTimeout(() => fillMenu(menu), 80); // let Spotify finish drawing its own items first
    }
  }).observe(document.documentElement, { childList: true, subtree: true });

  class ContextItem {
    constructor(name, onClick, shouldAdd = () => true, icon, disabled = false) { this.name = name; this.onClick = onClick; this.shouldAdd = shouldAdd; this.icon = icon; this.disabled = disabled; }
    register() { ctxItems.add(this); } deregister() { ctxItems.delete(this); }
  }
  class ContextSubMenu {
    constructor(name, items = [], shouldAdd = () => true, disabled = false, icon) { this.name = name; this.items = new Set(items); this.shouldAdd = shouldAdd; this.disabled = disabled; this.icon = icon; }
    addItem(i) { this.items.add(i); } removeItem(i) { this.items.delete(i); }
    register() { ctxItems.add(this); } deregister() { ctxItems.delete(this); }
  }
  S.ContextMenu = { Item: ContextItem, SubMenu: ContextSubMenu, _items: ctxItems, _lastTarget: () => ctxTarget };

  const menuItems = new Set();
  class MenuItem {
    constructor(name, isEnabled, onClick, icon) { this.name = name; this.isEnabled = isEnabled; this.onClick = onClick; this.icon = icon; }
    setState(v) { this.isEnabled = v; } setName(n) { this.name = n; } setIcon(i) { this.icon = i; }
    register() { menuItems.add(this); } deregister() { menuItems.delete(this); }
    _render() { const li = makeCtxButton({ name: this.name, icon: this.icon }, () => this.onClick(this)); if (this.isEnabled) li.firstChild.insertAdjacentHTML("beforeend", iconSvg("check")); return li; }
  }
  class MenuSubMenu {
    constructor(name, items = []) { this.name = name; this.items = new Set(items); }
    addItem(i) { this.items.add(i); } removeItem(i) { this.items.delete(i); }
    register() { menuItems.add(this); } deregister() { menuItems.delete(this); }
    _render() {
      const li = document.createElement("li"); li.className = "zs-ctx-sub";
      const head = makeCtxButton({ name: this.name + "  ›" }, () => {}); li.appendChild(head.firstChild);
      const ul = document.createElement("ul"); for (const it of this.items) ul.appendChild(it._render()); li.appendChild(ul);
      return li;
    }
  }
  S.Menu = { Item: MenuItem, SubMenu: MenuSubMenu };

  // ------------------------------------------------------------ tooltips (Tippy stand-in)
  S.Tippy = (el, opts = {}) => { const els = [].concat(el); for (const e of els) if (e && opts.content) e.title = typeof opts.content === "string" ? opts.content : ""; return { destroy() {}, setContent(c) { for (const e of els) e.title = c; }, show() {}, hide() {} }; };
  S.TippyProps = {};

  // ------------------------------------------------------------ webpack: React & friends
  S.ReactComponent = {};
  S.ReactHook = {};
  S.webpackChunkclient_web = [];
  function findWebpack() {
    const req = globalThis.__zest_require;
    if (!req || !req.c) return false;
    const mods = Object.values(req.c).map((m) => m && m.exports).filter(Boolean);
    const all = mods.flatMap((e) => [e, ...(typeof e === "object" ? Object.values(e).filter((v) => v && typeof v === "object") : [])]);
    S.React = mods.find((e) => e.createElement && e.useState && e.Component && e.version);
    S.ReactDOM = mods.find((e) => e.createRoot && e.createPortal) || mods.find((e) => e.render && e.createPortal);
    S.ReactJSX = mods.find((e) => e.jsx && e.jsxs && e.Fragment);
    S.ReactDOMServer = mods.find((e) => e.renderToString);
    if (!S.React || !S.ReactDOM) return false;
    S.Webpack = { require: req, cache: req.c, modules: req.m };
    const R = S.React;
    // a few components extensions reach for; simple stand-ins that keep the same props
    S.ReactComponent.TooltipWrapper = ({ label, children }) => (R.isValidElement(children) ? R.cloneElement(children, { title: typeof label === "string" ? label : undefined }) : children);
    S.ReactComponent.ButtonPrimary = (p) => R.createElement("button", { ...p, className: "zm-btn " + (p.className || ""), style: { border: 0, borderRadius: 999, padding: "8px 18px", fontWeight: 800, cursor: "pointer", background: "var(--essential-bright-accent,#1ed760)", color: "#000", ...(p.style || {}) } }, p.children);
    S.ReactComponent.ButtonSecondary = (p) => R.createElement("button", { ...p, style: { border: 0, borderRadius: 999, padding: "8px 18px", fontWeight: 800, cursor: "pointer", background: "none", color: "inherit", boxShadow: "inset 0 0 0 1px currentColor", ...(p.style || {}) } }, p.children);
    S.ReactComponent.ButtonTertiary = (p) => R.createElement("button", { ...p, style: { border: 0, background: "none", color: "inherit", cursor: "pointer", fontWeight: 700, ...(p.style || {}) } }, p.children);
    S.ReactComponent.TextComponent = ({ as = "span", children, ...rest }) => R.createElement(as, rest, children);
    S.ReactComponent.Slider = (p) => R.createElement("input", { type: "range", min: p.min || 0, max: p.max || 1, step: p.step || 0.01, value: p.value, onChange: (e) => p.onDragMove && p.onDragMove(Number(e.target.value)), style: { width: "100%" } });
    S.ReactComponent.ConfirmDialog = (p) => (p.isOpen === false ? null : R.createElement("div", { className: "zs-modal-bg" }, R.createElement("div", { className: "zs-modal" },
      R.createElement("header", null, R.createElement("h1", null, p.titleText)), R.createElement("div", { className: "zs-modal-body" }, R.createElement("p", null, p.descriptionText),
        R.createElement("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end" } },
          R.createElement("button", { onClick: p.onClose, className: "zs-pb", style: { width: "auto", padding: "8px 16px" } }, p.cancelText || "Cancel"),
          R.createElement("button", { onClick: p.onConfirm, className: "zs-pb", style: { width: "auto", padding: "8px 16px", color: "var(--essential-bright-accent)" } }, p.confirmText || "OK"))))));
    S.ReactComponent.IconComponent = ({ icon, iconSize = 16, ...rest }) => R.createElement("span", { ...rest, dangerouslySetInnerHTML: { __html: iconSvg(icon, iconSize) } });
    S.ReactComponent.Menu = ({ children }) => R.createElement("ul", { role: "menu", style: { listStyle: "none", margin: 0, padding: 4 } }, children);
    S.ReactComponent.MenuItem = ({ children, onClick, icon }) => R.createElement("li", null, R.createElement("button", { className: "zs-ctx-item", onClick }, icon ? R.createElement("span", { dangerouslySetInnerHTML: { __html: iconSvg(icon) } }) : null, children));
    S.ReactComponent.RightClickMenu = ({ children }) => children;
    S.ReactComponent.ContextMenu = ({ children }) => children;
    S.ReactHook.DragHandler = () => () => {};
    S.ReactHook.usePanelState = () => 0;
    S.ReactHook.useExtractedColor = () => "#535353";
    void all;
    return true;
  }

  // ------------------------------------------------------------ boot
  Z.ready.then(async (Pl) => {
    S.Platform = Pl;
    S._platform = globalThis.__zest_platform;
    S.Queue = null;
    S.Config.current_theme = Z.loaded.theme || "";
    S.Config.color_scheme = Z.loaded.scheme || "";
    // player events
    let lastUri = null, lastPaused = null;
    const fire = (type, data) => { for (const cb of listeners[type] || []) { try { cb({ type, data }); } catch (e) { console.error(e); } } };
    const onUpdate = () => {
      const s = Player.data;
      if (!s) return;
      const uri = s.item && s.item.uri;
      if (uri !== lastUri) { lastUri = uri; fire("songchange", s); }
      if (s.isPaused !== lastPaused) { lastPaused = s.isPaused; fire("onplaypause", s); }
      Player.origin = Pl.PlayerAPI;
    };
    Pl.PlayerAPI.getEvents().addListener("update", onUpdate);
    onUpdate();
    setInterval(() => { if (listeners.onprogress.size && Player.isPlaying()) fire("onprogress", Z.position()); }, 300);
    try { Player._volume = await Pl.PlaybackAPI.getVolume(); } catch {}
    try { Pl.PlaybackAPI.getEvents().addListener("volume", (e) => { Player._volume = (e && e.data && e.data.volume) ?? Player._volume; }); } catch {}
    setInterval(async () => { try { Player._volume = await Pl.PlaybackAPI.getVolume(); } catch {} }, 1000);
    try { Pl.History.listen(() => fire("appchange", { path: Pl.History.location.pathname })); } catch {}
    S.Events.platformLoaded.fire(Pl);
    // React & co. live in webpack's module cache; it fills up as Spotify starts.
    (function tryWebpack(n = 0) {
      if (findWebpack()) { log("ready: React " + S.React.version + ", " + Object.keys(S.GraphQL.Definitions).length + " GraphQL queries"); S.Events.webpackLoaded.fire(); return; }
      if (n > 200) { console.warn("[zest:spicetify] React not found; extensions that need Spicetify.React won't work"); S.Events.webpackLoaded.fire(); return; }
      setTimeout(() => tryWebpack(n + 1), 100);
    })();
  });
})();
