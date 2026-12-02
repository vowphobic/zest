// Zest loader: runs before Spotify's own code.
//  - waits for the patched bundle to hand over Spotify's internal "platform"
//    object and exposes it as Zest.Platform (like Spicetify.Platform)
//  - loads whichever extensions / theme are switched on in the Marketplace
(function () {
  if (window.Zest) return;
  const manifest = window.__zest_manifest || { extensions: [], themes: [], defaults: { extensions: [], theme: "" } };
  const read = (key, fallback) => { try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); } catch { return fallback; } };
  const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

  let resolveReady;
  const Zest = (window.Zest = {
    version: "2.0.0",
    manifest,
    Platform: {},
    ready: new Promise((r) => (resolveReady = r)),
    resolve(name) {
      try { return Zest.Platform.Registry.resolve(Symbol.for(name)); } catch { return undefined; }
    },
    log: (...a) => console.log("%c[zest]", "color:#9be15d", ...a),
    // what's switched on (saved per computer in Spotify's local storage)
    settings: {
      enabledExtensions: () => read("zest:extensions", manifest.defaults.extensions),
      setEnabledExtensions: (list) => write("zest:extensions", list),
      // active theme folder id + which of its color schemes ("custom:<name>" = one you made)
      theme: () => { const t = read("zest:theme", manifest.defaults.theme); return typeof t === "string" && !t.includes("--") ? t : ""; },
      setTheme: (id) => write("zest:theme", id),
      scheme: () => read("zest:scheme", ""),
      setScheme: (name) => write("zest:scheme", name),
      // color schemes made in the color editor: [{ name, colors }]
      customSchemes: () => read("zest:custom-schemes", []),
      setCustomSchemes: (list) => write("zest:custom-schemes", list),
      snippets: () => read("zest:snippets", []),
      setSnippets: (list) => write("zest:snippets", list),
    },
    loaded: { extensions: [], theme: "", scheme: "", themeJs: [] },

    // ---------------------------------------------------------------- themes
    // Spicetify-style color keys. A color.ini scheme or a theme made in the
    // theme maker is just a set of these (hex, with or without "#").
    themeKeys: ["main", "sidebar", "player", "card", "highlight", "text", "subtext", "button", "button-active",
      "main-elevated", "highlight-elevated", "selected-row", "shadow", "misc", "notification", "notification-error", "tab-active", "button-disabled"],
    allThemes: () => manifest.themes.concat(Zest.community.themeEntries()),
    findTheme: (id) => Zest.allThemes().find((t) => t.id === id) || null,

    // ------------------------------------------------------------ community add-ons
    // Spicetify-community extensions/themes installed from GitHub through the
    // Marketplace. Their code is saved locally so it works offline afterwards.
    community: {
      get() { const c = read("zest:community", null) || {}; c.extensions ||= {}; c.themes ||= {}; return c; },
      save(c) { write("zest:community", c); },
      themeEntries() {
        const c = Zest.community.get();
        return Object.entries(c.themes).map(([key, t]) => ({
          id: "community:" + key, name: t.name, description: t.description || "", author: t.author || "", tags: ["Community"],
          preview: t.preview || "", schemes: t.schemes || {}, cssText: t.css || "", includes: t.include || [], community: true, repo: t.repo,
        }));
      },
    },

    // Run JavaScript we stored as text (community extensions, theme includes).
    runCode(code, label) {
      const s = document.createElement("script");
      s.textContent = code + "\n//# sourceURL=zest-community/" + encodeURIComponent(label || "code") + ".js";
      s.dataset.zest = label || "";
      (document.head || document.documentElement).appendChild(s);
    },

    // ------------------------------------------------------------ custom apps
    // Spicetify-style custom apps (an index.js that defines a global render()).
    apps: {
      list: () => manifest.apps || [],
      _loaded: {},
      async load(app) {
        if (Zest.apps._loaded[app.id]) return Zest.apps._loaded[app.id];
        if (app.style) { const l = document.createElement("link"); l.rel = "stylesheet"; l.href = app.style; document.head.appendChild(l); }
        const prev = window.render;
        await new Promise((ok, fail) => { const s = document.createElement("script"); s.src = app.script; s.onload = ok; s.onerror = () => fail(new Error("Couldn't load " + app.script)); document.head.appendChild(s); });
        const render = window.render !== prev ? window.render : null;
        if (prev === undefined) { try { delete window.render; } catch { window.render = undefined; } } else window.render = prev;
        if (typeof render !== "function") throw new Error(app.name + " doesn't define a render() function");
        return (Zest.apps._loaded[app.id] = render);
      },
    },
    // the colors a theme + scheme name resolve to (null = Spotify's own colors)
    schemeColors(themeId, scheme) {
      if (scheme && scheme.startsWith("custom:")) {
        const c = Zest.settings.customSchemes().find((s) => s.name === scheme.slice(7));
        if (c) return c.colors;
      }
      const t = Zest.findTheme(themeId);
      if (!t || !t.schemes) return null;
      const names = Object.keys(t.schemes);
      return t.schemes[scheme] || t.schemes[names[0]] || null;
    },

    // Turn a color scheme into CSS: --spice-* variables (so Spicetify-style
    // user.css files work) mapped onto Spotify's own "encore" variables.
    themeCss(colors) {
      const hex = (v) => { v = String(v || "").trim().replace(/^#/, ""); if (v.length === 3) v = v.replace(/./g, "$&$&"); return /^[0-9a-f]{6}$/i.test(v) ? "#" + v.toLowerCase() : null; };
      const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
      const mix = (a, b, t) => "#" + rgb(a).map((x, i) => Math.round(x + (rgb(b)[i] - x) * t).toString(16).padStart(2, "0")).join("");
      const lum = (h) => { const [r, g, b] = rgb(h).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
      const c = {};
      for (const k of Object.keys(colors || {})) { const h = hex(colors[k]); if (h) c[k] = h; }
      c.main ||= "#121212"; c.text ||= "#ffffff"; c.subtext ||= mix(c.text, c.main, 0.3); c.button ||= "#1ed760";
      c.sidebar ||= mix(c.main, "#000000", 0.5); c.player ||= c.sidebar; c.card ||= mix(c.main, c.text, 0.06);
      c.highlight ||= mix(c.main, c.text, 0.1); c["main-elevated"] ||= c.card; c["highlight-elevated"] ||= mix(c.card, c.text, 0.08);
      c["button-active"] ||= mix(c.button, "#ffffff", 0.15); c["selected-row"] ||= c.text; c.misc ||= mix(c.subtext, c.main, 0.4);
      c.shadow ||= "#000000"; c.notification ||= "#3d91f4"; c["notification-error"] ||= "#e22134"; c["tab-active"] ||= c.highlight; c["button-disabled"] ||= c.misc;
      const a = (h, al) => "rgba(" + rgb(h).join(",") + "," + al + ")";
      const onAccent = lum(c.button) > 0.35 ? "#000000" : "#ffffff";
      const spice = Object.keys(c).map((k) => `--spice-${k}:${c[k]};--spice-rgb-${k}:${rgb(c[k]).join(",")};`).join("");
      return `:root{${spice}}
html.encore-dark-theme,html.encore-dark-theme .encore-base-set{
--background-base:${c.main};--background-highlight:${c.highlight};--background-press:${mix(c.main, "#000000", 0.3)};
--background-elevated-base:${c["main-elevated"]};--background-elevated-highlight:${c["highlight-elevated"]};--background-elevated-press:${mix(c["main-elevated"], "#000000", 0.2)};
--background-tinted-base:${a(c["selected-row"], 0.1)};--background-tinted-highlight:${a(c["selected-row"], 0.14)};--background-tinted-press:${a(c["selected-row"], 0.22)};
--text-base:${c.text};--essential-base:${c.text};--decorative-base:${c.text};
--text-subdued:${c.subtext};--essential-subdued:${c.misc};--decorative-subdued:${mix(c.main, c.text, 0.15)};
--essential-bright-accent:${c.button};--text-bright-accent:${c.button};--essential-positive:${c.button};--text-positive:${c.button};
--essential-announcement:${c.notification};--essential-negative:${c["notification-error"]};}
html.encore-dark-theme .encore-bright-accent-set{--background-base:${c.button};--background-highlight:${c["button-active"]};--background-press:${mix(c.button, "#000000", 0.15)};--text-base:${onAccent};--essential-base:${onAccent};}
body,.Root__top-container,[data-testid="root"]>div,#global-nav-bar{background-color:${c.sidebar}}
[data-testid="now-playing-bar"]{background-color:${c.player}}`;
    },

    // Switch theme + color scheme instantly. Pass "" for Spotify's normal look.
    // A theme.js only loads once per session, so switching away from a theme
    // that has one returns true = "reload needed to fully remove it".
    applyTheme(id, scheme) {
      if (scheme === undefined) scheme = Zest.settings.scheme();
      for (const n of document.querySelectorAll(".zest-theme")) n.remove();
      document.documentElement.removeAttribute("data-zest-theme");
      const t = id ? Zest.findTheme(id) : null;
      const add = (node) => { node.classList.add("zest-theme"); document.head.appendChild(node); };
      const colors = Zest.schemeColors(t ? t.id : "", scheme);
      if (colors) { const s = document.createElement("style"); s.textContent = Zest.themeCss(colors); add(s); }
      if (t) {
        document.documentElement.setAttribute("data-zest-theme", t.id);
        for (const href of [t.file && "/zest/themes/" + t.file, t.userCss].filter(Boolean)) {
          const l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; add(l);
        }
        if (t.cssText) { const s = document.createElement("style"); s.textContent = t.cssText; add(s); }
        if (t.themeJs && !Zest.loaded.themeJs.includes(t.id)) {
          const s = document.createElement("script"); s.src = t.themeJs; document.head.appendChild(s);
          Zest.loaded.themeJs.push(t.id);
        }
        if (t.includes && t.includes.length && !Zest.loaded.themeJs.includes(t.id)) {
          for (const code of t.includes) Zest.runCode(code, t.name + "-theme");
          Zest.loaded.themeJs.push(t.id);
        }
      }
      if (window.Spicetify && window.Spicetify.Config) { window.Spicetify.Config.current_theme = t ? t.name : ""; window.Spicetify.Config.color_scheme = scheme || ""; }
      // live (animated) background for themes that have one
      if (Zest.live) {
        const want = t && t.live ? JSON.stringify(t.live) + "|" + (scheme || "") : "";
        const now = Zest.live.active() && Zest.live._opts ? Zest.live._opts.__key : "";
        if (!want) Zest.live.stop();
        else if (want !== now || !Zest.live.active()) { Zest.live._opts = JSON.parse(JSON.stringify(t.live)); Zest.live._opts.__key = want; Zest.live.start(t.live); }
      }
      Zest.loaded.theme = t ? t.id : "";
      Zest.loaded.scheme = colors ? scheme || "" : "";
      return Zest.loaded.themeJs.some((x) => x !== Zest.loaded.theme && !(Zest.findTheme(x) || {}).liveSwitch);
    },

    // Snippets: small CSS tweaks, switched on/off instantly.
    applySnippets(ids) {
      if (ids === undefined) ids = Zest.settings.snippets();
      let s = document.getElementById("zest-snippets");
      if (!s) { s = document.createElement("style"); s.id = "zest-snippets"; }
      s.textContent = (manifest.snippets || []).filter((x) => ids.includes(x.id)).map((x) => "/* " + x.name + " */\n" + x.css).join("\n");
      document.head.appendChild(s); // last, so snippets win over themes
    },

    // Temporary colors while the theme maker is open (null removes them).
    previewTheme(colors) {
      let s = document.getElementById("zest-theme-preview");
      if (!colors) { if (s) s.remove(); return; }
      if (!s) { s = document.createElement("style"); s.id = "zest-theme-preview"; }
      s.textContent = Zest.themeCss(colors);
      document.head.appendChild(s); // re-append so it always wins
    },

    // Read one or more [Scheme] sections from Spicetify's color.ini format.
    parseColorIni(text) {
      const schemes = {}; let cur = null;
      for (const raw of String(text).split(/\r?\n/)) {
        const line = raw.replace(/;.*$/, "").trim();
        if (!line || line.startsWith("#")) continue;
        const sec = line.match(/^\[(.+)\]$/);
        if (sec) { cur = schemes[sec[1].trim()] = {}; continue; }
        const kv = line.match(/^([\w-]+)\s*=\s*#?([0-9a-fA-F]{3,6})\b/);
        if (kv) (cur ||= schemes.Imported = {})[kv[1].toLowerCase()] = kv[2];
      }
      return schemes;
    },
    toColorIni(name, colors) {
      return "[" + name.replace(/[\[\]]/g, "") + "]\n" + Object.entries(colors).map(([k, v]) => k.padEnd(18) + " = " + String(v).replace(/^#/, "")).join("\n") + "\n";
    },

    // Lyrics for a track, straight from Spotify's own lyrics service (the same
    // data its built-in lyrics view shows). Cached per track.
    // -> { synced, syncType, provider, lines: [{ start, end, text }] } or null
    _lyricsCache: new Map(),
    async getLyrics(item) {
      if (!item || !item.uri || !item.uri.startsWith("spotify:track:")) return null;
      if (Zest._lyricsCache.has(item.uri)) return Zest._lyricsCache.get(item.uri);
      const imgs = item.images || [];
      const img = (imgs.find((i) => i.label === "standard") || imgs[0] || {}).url || "";
      let result = null;
      try {
        const res = await Zest.Platform.RequestBuilder.build()
          .withHost("https://spclient.wg.spotify.com/color-lyrics/v2")
          .withPath(`/track/${encodeURIComponent(item.uri.split(":")[2])}/image/${encodeURIComponent(img)}`)
          .withQueryParameters({ format: "json", vocalRemoval: false })
          .withEndpointIdentifier("/track/{trackId}")
          .send();
        const L = res && res.body && res.body.lyrics;
        if (L && Array.isArray(L.lines) && L.lines.length) {
          const synced = L.syncType === "LINE_SYNCED" || L.syncType === "SYLLABLE_SYNCED";
          const lines = L.lines.map((l, i, all) => ({
            start: Number(l.startTimeMs) || 0,
            end: Number(l.endTimeMs) || Number(all[i + 1] && all[i + 1].startTimeMs) || 0,
            text: (l.words || "").trim(),
          }));
          for (let i = 0; i < lines.length; i++) if (!lines[i].end || lines[i].end <= lines[i].start) lines[i].end = lines[i + 1] ? lines[i + 1].start : lines[i].start + 5000;
          result = { synced, syncType: L.syncType, provider: L.providerDisplayName || L.provider || "", rtl: !!L.isRtlLanguage, lines };
        }
      } catch (e) {
        // 404 = no lyrics for this song
      }
      Zest._lyricsCache.set(item.uri, result);
      if (Zest._lyricsCache.size > 200) Zest._lyricsCache.delete(Zest._lyricsCache.keys().next().value);
      return result;
    },

    // Position of the current song in ms, accounting for time since the last update.
    position() {
      const s = Zest.Platform.PlayerAPI && Zest.Platform.PlayerAPI.getState();
      if (!s) return 0;
      const p = s.isPaused ? s.positionAsOfTimestamp : s.positionAsOfTimestamp + (Date.now() - s.timestamp) * (s.speed || 1);
      return Math.max(0, Math.min(p, s.duration || p));
    },

    // "spotify:image:abc" -> "https://i.scdn.co/image/abc"
    imageUrl: (u) => (u && u.startsWith("spotify:image:") ? "https://i.scdn.co/image/" + u.slice(14) : u || ""),

    // Small message at the bottom of the screen.
    toast(text, ms = 2500) {
      let box = document.getElementById("zest-toast");
      if (!box) {
        box = document.createElement("div");
        box.id = "zest-toast";
        box.setAttribute("role", "status");
        box.style.cssText = "position:fixed;left:50%;bottom:110px;transform:translateX(-50%);z-index:10001;padding:10px 18px;border-radius:8px;" +
          "background:var(--text-base,#fff);color:var(--background-base,#121212);font-family:inherit;font-weight:600;font-size:14px;line-height:1.3;" +
          "box-shadow:0 8px 24px rgba(0,0,0,.5);opacity:0;transition:opacity .2s;pointer-events:none;max-width:80vw;text-align:center";
        document.body.appendChild(box);
      }
      box.textContent = text;
      box.style.opacity = "1";
      clearTimeout(box._t);
      box._t = setTimeout(() => (box.style.opacity = "0"), ms);
    },

    // Buttons in Spotify's top bar, next to the profile picture. React can
    // re-render the bar at any time, so we keep re-attaching them.
    topbar: {
      _buttons: [],
      // svg can be any HTML (an icon, or text for wide buttons). Returns the spec;
      // change spec.svg + call Zest.topbar.update(id) to change what it shows.
      // placement "nav" = big round button next to Spotify's Home button (like Spicetify's apps);
      // default = small button next to the profile picture.
      add({ id, title, svg, onClick, wide = false, className = "", placement = "right" }) {
        const spec = { id, title, svg, onClick, wide, className, placement };
        Zest.topbar._buttons.push(spec);
        Zest.topbar._attach();
        return spec;
      },
      update(id) {
        const spec = Zest.topbar._buttons.find((b) => b.id === id);
        const el = document.getElementById(id);
        if (spec && el) el.innerHTML = spec.svg;
      },
      _allowFloat: false,
      // Where to put the buttons: next to the profile picture if Spotify's top bar
      // looks like we expect; otherwise (other Spotify versions, logged-out
      // screens...) a small floating bar in the top-right corner.
      _anchor() {
        const user = document.querySelector('[data-testid="user-widget-link"], [data-testid="user-widget-avatar"], button[data-testid="login-button"]');
        let slot = user && user.parentElement;
        while (slot && slot.parentElement && !slot.parentElement.matches('[data-testid="global-nav-bar"], header, nav') && slot.parentElement.children.length < 2) slot = slot.parentElement;
        if (slot && slot.parentElement) return { parent: slot.parentElement, before: slot };
        if (!Zest.topbar._allowFloat) return null;
        let float = document.getElementById("zest-float");
        if (!float) {
          float = document.createElement("div");
          float.id = "zest-float";
          float.style.cssText = "position:fixed;top:12px;right:150px;z-index:9999;display:flex;gap:4px;-webkit-app-region:no-drag";
          document.body.appendChild(float);
        }
        return { parent: float, before: null };
      },
      _attach() {
        const right = Zest.topbar._anchor();
        const home = document.querySelector('[data-testid="home-button"]');
        for (const b of Zest.topbar._buttons) {
          if (document.getElementById(b.id)) continue;
          let spot = right;
          if (b.placement === "nav" && home && home.parentElement) {
            // after Home and after any nav buttons we already placed
            let after = home;
            while (after.nextElementSibling && after.nextElementSibling.classList.contains("zest-nav-btn")) after = after.nextElementSibling;
            spot = { parent: home.parentElement, before: after.nextElementSibling };
          }
          if (!spot) continue;
          const btn = document.createElement("button");
          btn.id = b.id;
          btn.className = "zest-topbar-btn" + (b.wide ? " zest-topbar-wide" : "") + (b.className ? " " + b.className : "") +
            (spot !== right ? " zest-nav-btn" : "");
          btn.title = b.title;
          btn.setAttribute("aria-label", b.title);
          btn.innerHTML = b.svg;
          btn.addEventListener("click", b.onClick);
          spot.parent.insertBefore(btn, spot.before || null);
        }
      },
    },
  });

  document.addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent =
      // centred in Spotify's top bar, never squashed or pushed off the edge
      ".zest-topbar-btn{position:relative;top:auto;display:inline-flex;align-items:center;justify-content:center;gap:7px;align-self:center;flex:0 0 auto;" +
      "box-sizing:border-box;width:32px;height:32px;min-width:32px;margin:0 4px;padding:0;border:0;border-radius:50%;line-height:1;" +
      "background:var(--background-tinted-base,#ffffff1a);color:var(--text-base,#fff);cursor:pointer;font-family:inherit;-webkit-app-region:no-drag;transition:transform .1s,background .15s}" +
      ".zest-topbar-btn:hover{background:var(--background-tinted-highlight,#ffffff24);transform:scale(1.05)}" +
      ".zest-topbar-btn svg{width:16px;height:16px;flex:0 0 auto;display:block}" +
      ".zest-topbar-wide{width:auto;padding:0 14px;border-radius:999px;font-weight:700;font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}" +
      // big round buttons beside Home, matching Spotify's Home button
      ".zest-topbar-btn.zest-nav-btn{width:48px;height:48px;min-width:48px;margin:0 0 0 8px;border-radius:50%;background:var(--background-elevated-base,#1f1f1f);color:var(--text-subdued,#b3b3b3)}" +
      ".zest-topbar-btn.zest-nav-btn:hover{color:var(--text-base,#fff);background:var(--background-elevated-highlight,#2a2a2a);transform:scale(1.04)}" +
      ".zest-topbar-btn.zest-nav-btn svg{width:24px;height:24px}";
    document.head.appendChild(style);
    // Spotify changes the page constantly; re-check our buttons at most once per frame
    let queued = false;
    new MutationObserver(() => {
      if (queued || !Zest.topbar._buttons.length) return;
      queued = true;
      requestAnimationFrame(() => { queued = false; Zest.topbar._attach(); });
    }).observe(document.body, { childList: true, subtree: true });
    Zest.topbar._attach();
    // Give Spotify a few seconds to draw its top bar before falling back to the floating bar.
    setTimeout(() => { Zest.topbar._allowFloat = true; Zest.topbar._attach(); }, 5000);
    // First run on this computer: say hello so it's obvious Zest is installed.
    try {
      if (!localStorage.getItem("zest:welcomed")) {
        localStorage.setItem("zest:welcomed", "1");
        setTimeout(() => Zest.toast("Zest is installed! Click the Z button or press Ctrl+Alt+Z to open the Marketplace.", 8000), 4000);
      }
    } catch {}
  });

  // One-time move of color themes made with the old (v1) theme maker into "Your color schemes".
  try {
    const old = read("zest:custom-themes", null);
    if (Array.isArray(old) && old.length) {
      const list = Zest.settings.customSchemes();
      for (const t of old) if (t && t.name && t.colors && !list.some((c) => c.name === t.name)) list.push({ name: t.name, colors: t.colors });
      Zest.settings.setCustomSchemes(list);
    }
    localStorage.removeItem("zest:custom-themes");
  } catch {}

  // Load the active theme + extensions. Scripts keep their order (async=false).
  const known = new Set(manifest.extensions.map((e) => e.id));
  for (const id of Zest.settings.enabledExtensions()) {
    if (!known.has(id)) continue;
    const s = document.createElement("script");
    s.src = "/zest/ext/" + id + ".js";
    s.async = false;
    document.head.appendChild(s);
    Zest.loaded.extensions.push(id);
  }
  // Theme goes in once the page has parsed so it sits after Spotify's own CSS.
  document.addEventListener("DOMContentLoaded", () => {
    Zest.applyTheme(Zest.settings.theme());
    Zest.applySnippets();
    // community extensions (installed from the Marketplace's Community view)
    const c = Zest.community.get();
    for (const [key, x] of Object.entries(c.extensions)) {
      if (x.enabled === false || !x.code) continue;
      try { Zest.runCode(x.code, key); Zest.loaded.community = (Zest.loaded.community || []).concat(key); } catch (e) { console.error("[zest] community extension " + key, e); }
    }
  });

  (function waitForPlatform() {
    const p = globalThis.__zest_platform;
    if (!p) return setTimeout(waitForPlatform, 50);

    for (const key of Object.keys(p)) {
      try {
        if (key.startsWith("get") && typeof p[key] === "function") Zest.Platform[key.slice(3)] = p[key]();
        else Zest.Platform[key] = p[key];
      } catch (e) {
        console.warn("[zest] could not read platform." + key, e);
      }
    }

    // Spotify registers most of its APIs in a DI container keyed by Symbol.for("<Name>API").
    const reg = Zest.Platform.Registry;
    if (reg && reg._map) {
      for (const [sym] of reg._map.entries()) {
        const name = sym && sym.description;
        if (typeof name !== "string" || !name.endsWith("API") || name in Zest.Platform) continue;
        try { Zest.Platform[name] = reg.resolve(sym); } catch {}
      }
    }

    Zest.log("platform ready, Spotify " + Zest.Platform.version);
    resolveReady(Zest.Platform);
  })();
})();
