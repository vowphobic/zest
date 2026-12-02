// Zest Marketplace: a full page inside Spotify's main area (Z button in the top
// bar, or Ctrl+Alt+Z). Tabs: Extensions, Themes, Snippets, Installed, plus a
// settings page. Extensions apply after a reload; themes and snippets apply instantly.
(function () {
  const Z = window.Zest;
  if (!Z) return;
  const { manifest, settings } = Z;
  manifest.snippets = manifest.snippets || [];

  // ------------------------------------------------------------------ styles
  const css = `
#zest-market{position:absolute;inset:0;z-index:60;overflow-y:auto;background:rgb(var(--spice-rgb-main,18,18,18));color:var(--text-base,#fff);font-family:inherit;border-radius:inherit;scrollbar-gutter:stable;isolation:isolate;contain:paint}
#zest-market *{box-sizing:border-box}
#zest-market button{font-family:inherit}
.zm-wrap{max-width:1400px;margin:0 auto;padding:24px 28px 72px}
.zm-head{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.zm-logo{width:52px;height:52px;flex:0 0 auto;border-radius:14px;display:flex;align-items:center;justify-content:center;color:#0b1a07;background:linear-gradient(135deg,#c6f36b,#3ddc84)}
.zm-logo svg{width:26px;height:26px}
.zm-title h1{font-size:32px;font-weight:900;margin:0;line-height:1.05;letter-spacing:-.02em}
.zm-title p{margin:4px 0 0;color:var(--text-subdued,#b3b3b3);font-size:14px}
.zm-tools{display:flex;align-items:center;gap:8px;margin-left:auto;flex:1;justify-content:flex-end;min-width:240px}
.zm-search{display:flex;align-items:center;gap:8px;flex:1;max-width:340px;height:42px;padding:0 14px;border-radius:999px;background:var(--background-tinted-base,#ffffff1a);box-shadow:inset 0 0 0 1px transparent}
.zm-search:focus-within{box-shadow:inset 0 0 0 2px var(--text-base,#fff)}
.zm-search svg{width:16px;height:16px;flex:0 0 auto;opacity:.7}
.zm-search input{flex:1;min-width:0;background:none;border:0;outline:none;color:inherit;font-family:inherit;font-size:14px}
.zm-iconbtn{width:42px;height:42px;flex:0 0 auto;border:0;border-radius:50%;display:flex;align-items:center;justify-content:center;cursor:pointer;background:var(--background-tinted-base,#ffffff1a);color:var(--text-base,#fff)}
.zm-iconbtn:hover{background:var(--background-tinted-highlight,#ffffff24)}
.zm-iconbtn.on{background:var(--text-base,#fff);color:var(--background-base,#121212)}
.zm-iconbtn svg{width:18px;height:18px}
.zm-tabs{display:flex;gap:2px;margin-top:24px;border-bottom:1px solid var(--background-tinted-highlight,#ffffff24);overflow-x:auto;scrollbar-width:none}
.zm-tab{position:relative;display:flex;align-items:center;gap:9px;padding:12px 18px 14px;border:0;background:none;cursor:pointer;white-space:nowrap;color:var(--text-subdued,#b3b3b3);font-size:15px;font-weight:700}
.zm-tab svg{width:18px;height:18px}
.zm-tab:hover{color:var(--text-base,#fff)}
.zm-tab[aria-selected=true]{color:var(--text-base,#fff)}
.zm-tab[aria-selected=true]::after{content:"";position:absolute;left:10px;right:10px;bottom:-1px;height:3px;border-radius:3px 3px 0 0;background:var(--essential-bright-accent,#1ed760)}
.zm-count{min-width:24px;text-align:center;font-size:12px;font-weight:800;padding:2px 8px;border-radius:999px;background:var(--background-tinted-base,#ffffff1a);color:var(--text-subdued,#b3b3b3)}
.zm-tab[aria-selected=true] .zm-count{background:var(--text-base,#fff);color:var(--background-base,#121212)}
.zm-banner{position:relative;z-index:3;display:flex;align-items:center;gap:12px;margin-top:16px;padding:12px 14px 12px 18px;border-radius:12px;font-weight:700;font-size:14px;
  background:var(--essential-bright-accent,#1ed760);color:var(--zm-on-accent,#000);box-shadow:0 10px 30px rgba(0,0,0,.4)}
.zm-banner span{flex:1}
.zm-banner button{border:0;border-radius:999px;padding:8px 18px;font-weight:800;font-size:13px;cursor:pointer;background:var(--zm-on-accent,#000);color:var(--essential-bright-accent,#1ed760)}
.zm-bar{display:flex;align-items:center;gap:8px;margin:18px 0 16px;flex-wrap:wrap}
.zm-chip{border:0;border-radius:999px;padding:7px 14px;font-size:13px;font-weight:700;cursor:pointer;background:var(--background-tinted-base,#ffffff1a);color:var(--text-base,#fff)}
.zm-chip:hover{background:var(--background-tinted-highlight,#ffffff24)}
.zm-chip.on{background:var(--text-base,#fff);color:var(--background-base,#121212)}
.zm-results{margin-left:auto;font-size:13px;color:var(--text-subdued,#b3b3b3)}
.zm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:18px}
.zm-card{position:relative;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:var(--background-elevated-base,#1f1f1f);transition:background .15s}
.zm-card:hover{background:var(--background-elevated-highlight,#2a2a2a)}
.zm-card.clickable{cursor:pointer}
.zm-card.active{box-shadow:0 0 0 2px var(--essential-bright-accent,#1ed760)}
.zm-art{position:relative;aspect-ratio:16/9;display:flex;align-items:center;justify-content:center;overflow:hidden;font-size:54px;line-height:1}
.zm-art img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .3s}
.zm-card:hover .zm-art img{transform:scale(1.03)}
.zm-badge{position:absolute;top:10px;left:10px;display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.75);color:#fff;font-size:12px;font-weight:800}
.zm-badge svg{width:12px;height:12px}
.zm-body{display:flex;flex-direction:column;gap:6px;padding:14px 16px 16px;flex:1}
.zm-name{font-size:16px;font-weight:800;line-height:1.25}
.zm-author{font-size:12px;color:var(--text-subdued,#b3b3b3)}
.zm-desc{font-size:13px;line-height:1.45;color:var(--text-subdued,#b3b3b3);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden}
.zm-tags{display:flex;flex-wrap:wrap;gap:6px;margin-top:2px}
.zm-tag{font-size:11px;font-weight:700;padding:3px 9px;border-radius:999px;background:var(--background-tinted-base,#ffffff1a);color:var(--text-subdued,#b3b3b3)}
.zm-foot{display:flex;align-items:center;gap:8px;margin-top:auto;padding-top:12px}
.zm-btn{border:0;border-radius:999px;padding:9px 20px;font-size:13px;font-weight:800;cursor:pointer;background:var(--essential-bright-accent,#1ed760);color:var(--zm-on-accent,#000);transition:transform .1s}
.zm-btn:hover{transform:scale(1.04)}
.zm-btn.ghost{background:none;color:var(--text-base,#fff);box-shadow:inset 0 0 0 1px var(--essential-subdued,#7c7c7c)}
.zm-btn.ghost:hover{box-shadow:inset 0 0 0 1px var(--text-base,#fff)}
.zm-btn.danger{background:none;color:var(--text-negative,#f3727f);box-shadow:inset 0 0 0 1px currentColor}
.zm-dots{display:flex;align-items:center;gap:4px;font-size:12px;color:var(--text-subdued,#b3b3b3)}
.zm-dots i{width:14px;height:14px;border-radius:50%;box-shadow:inset 0 0 0 1px rgba(255,255,255,.18)}
.zm-dots span{margin-left:4px}
.zm-switch{position:relative;width:44px;height:24px;flex:0 0 auto;border:0;border-radius:12px;cursor:pointer;background:#6a6a6a;transition:background .15s}
.zm-switch::after{content:"";position:absolute;top:3px;left:3px;width:18px;height:18px;border-radius:50%;background:#fff;transition:left .15s}
.zm-switch[aria-checked=true]{background:var(--essential-bright-accent,#1ed760)}
.zm-switch[aria-checked=true]::after{left:23px}
.zm-snip{flex-direction:row;align-items:flex-start;gap:14px;padding:16px}
.zm-snip .zm-body{padding:0}
.zm-snip-icon{width:40px;height:40px;flex:0 0 auto;border-radius:10px;display:flex;align-items:center;justify-content:center;background:var(--background-tinted-base,#ffffff1a)}
.zm-snip-icon svg{width:20px;height:20px}
.zm-empty{padding:48px 0;text-align:center;color:var(--text-subdued,#b3b3b3);font-size:15px}
.zm-empty b{display:block;color:var(--text-base,#fff);font-size:18px;margin-bottom:6px}
.zm-mock{width:100%;height:100%;display:grid;grid-template-columns:22% 1fr 20%;grid-template-rows:12% 1fr 14%;gap:4%;padding:5%;background:var(--s)}
.zm-mock i{display:block;border-radius:6px;background:var(--m)}
.zm-mock .t{grid-column:1/-1;background:none;display:flex;gap:6%;align-items:center;justify-content:center}
.zm-mock .t::before{content:"";width:40%;height:70%;border-radius:999px;background:var(--c)}
.zm-mock .mn{display:grid;grid-template-columns:repeat(3,1fr);gap:8%;padding:8%;align-content:start}
.zm-mock .mn b{aspect-ratio:1;border-radius:4px;background:var(--c)}
.zm-mock .mn b:first-child{background:var(--b)}
.zm-mock .r{background:var(--c)}
.zm-mock .p{grid-column:1/-1;background:var(--p);display:flex;align-items:center;justify-content:center}
.zm-mock .p::before{content:"";width:10%;aspect-ratio:1;border-radius:50%;background:var(--t)}
.zm-mock .p::after{content:"";width:30%;height:10%;margin-left:4%;border-radius:4px;background:var(--b)}
.zm-back{display:inline-flex;align-items:center;gap:8px;margin:20px 0 16px;border:0;background:none;color:var(--text-subdued,#b3b3b3);font-size:14px;font-weight:700;cursor:pointer;padding:0}
.zm-back:hover{color:var(--text-base,#fff)}
.zm-detail{display:grid;grid-template-columns:minmax(0,1.4fr) minmax(280px,1fr);gap:28px;align-items:start}
.zm-detail .zm-art{border-radius:14px;box-shadow:0 20px 50px rgba(0,0,0,.5)}
.zm-detail h2{font-size:34px;font-weight:900;margin:0;letter-spacing:-.02em}
.zm-detail .zm-desc{-webkit-line-clamp:unset;font-size:14px}
.zm-section{font-size:13px;font-weight:800;text-transform:uppercase;letter-spacing:.08em;color:var(--text-subdued,#b3b3b3);margin:22px 0 10px}
.zm-schemes{display:flex;flex-direction:column;gap:8px}
.zm-scheme{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:10px;border:0;cursor:pointer;text-align:left;color:inherit;background:var(--background-elevated-base,#1f1f1f)}
.zm-scheme:hover{background:var(--background-elevated-highlight,#2a2a2a)}
.zm-scheme.on{box-shadow:inset 0 0 0 2px var(--essential-bright-accent,#1ed760)}
.zm-scheme .zm-dots i{width:18px;height:18px}
.zm-scheme b{flex:1;font-size:14px}
.zm-scheme small{font-size:12px;color:var(--essential-bright-accent,#1ed760);font-weight:800}
.zm-scheme .zm-mini{border:0;background:none;color:var(--text-subdued,#b3b3b3);cursor:pointer;font-size:12px;font-weight:700;padding:4px 6px;border-radius:6px}
.zm-scheme .zm-mini:hover{color:var(--text-base,#fff);background:var(--background-tinted-base,#ffffff1a)}
.zm-actions{display:flex;flex-wrap:wrap;gap:10px;margin-top:20px}
.zm-list{display:flex;flex-direction:column;gap:8px}
.zm-row{display:flex;align-items:center;gap:14px;padding:12px 14px;border-radius:12px;background:var(--background-elevated-base,#1f1f1f)}
.zm-row .zm-rowicon{width:44px;height:44px;flex:0 0 auto;border-radius:10px;display:flex;align-items:center;justify-content:center;font-size:24px;overflow:hidden}
.zm-row .zm-rowicon img,.zm-row .zm-rowicon .zm-mock{width:100%;height:100%;object-fit:cover}
.zm-row .zm-rowtext{flex:1;min-width:0}
.zm-row .zm-desc{-webkit-line-clamp:1}
.zm-settings{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:16px;margin-top:20px}
.zm-panel{padding:18px;border-radius:12px;background:var(--background-elevated-base,#1f1f1f);display:flex;flex-direction:column;gap:10px}
.zm-panel h3{margin:0;font-size:17px;font-weight:800}
.zm-panel p{margin:0;font-size:13px;line-height:1.45;color:var(--text-subdued,#b3b3b3)}
.zm-panel textarea,.zm-in{width:100%;border:1px solid transparent;border-radius:8px;padding:9px 11px;font-family:inherit;font-size:13px;color:var(--text-base,#fff);background:var(--background-tinted-base,#ffffff1a);outline:none}
.zm-panel textarea{font-family:Consolas,monospace;font-size:12px;resize:vertical;min-height:90px}
.zm-panel textarea:focus,.zm-in:focus{border-color:var(--text-base,#fff)}
.zm-kv{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;font-size:13px}
.zm-kv span{color:var(--text-subdued,#b3b3b3)}
.zm-editor{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(260px,1fr);gap:24px;align-items:start}
.zm-fields{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.zm-field{display:flex;align-items:center;gap:10px;padding:8px 10px;border-radius:10px;background:var(--background-elevated-base,#1f1f1f);font-size:13px}
.zm-field span{flex:1}
.zm-field input[type=color]{width:34px;height:34px;flex:0 0 auto;border:0;padding:0;background:none;cursor:pointer}
.zm-field .zm-in{width:84px;padding:5px 7px;font-family:Consolas,monospace;font-size:12px}
.zm-segs{display:inline-flex;gap:2px;margin-top:18px;padding:3px;border-radius:999px;background:var(--background-tinted-base,#ffffff1a)}
.zm-seg{border:0;border-radius:999px;padding:7px 18px;font-size:13px;font-weight:800;cursor:pointer;background:none;color:var(--text-subdued,#b3b3b3)}
.zm-seg:hover{color:var(--text-base,#fff)}
.zm-seg.on{background:var(--text-base,#fff);color:var(--background-base,#121212)}
.zm-note{margin-top:14px;padding:12px 16px;border-radius:10px;font-size:13px;line-height:1.5;color:var(--text-subdued,#b3b3b3);background:var(--background-elevated-base,#1f1f1f);box-shadow:inset 3px 0 0 var(--essential-warning,#ffa42b)}
.zm-note b{color:var(--text-base,#fff)}
.zm-art-letter{font-size:56px;font-weight:900;color:rgba(255,255,255,.85)}
.zm-art img{position:absolute;inset:0}
a.zm-btn{text-decoration:none;display:inline-block}
.zm-apppage{position:absolute;inset:0;z-index:60;overflow-y:auto;background:rgb(var(--spice-rgb-main,18,18,18));color:var(--text-base,#fff);border-radius:inherit;isolation:isolate;contain:paint}
.zm-apphead{position:sticky;top:0;z-index:2;display:flex;align-items:center;gap:12px;padding:12px 20px;background:rgb(var(--spice-rgb-main,18,18,18));border-bottom:1px solid var(--background-tinted-base,#ffffff1a)}
.zm-apphead b{flex:1;font-size:18px}
@media (max-width:820px){.zm-detail,.zm-editor{grid-template-columns:1fr}.zm-fields{grid-template-columns:1fr}.zm-wrap{padding:18px 16px 60px}}`;

  // ------------------------------------------------------------------ icons
  const I = {
    logo: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M3 2h10v2.2L6.2 12H13v2H3v-2.2L9.8 4H3z"/></svg>',
    search: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M7 1.5a5.5 5.5 0 1 0 3.4 9.83l3.13 3.14 1.06-1.06-3.13-3.13A5.5 5.5 0 0 0 7 1.5zM3 7a4 4 0 1 1 8 0 4 4 0 0 1-8 0z"/></svg>',
    gear: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 5.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM6.9 1h2.2l.4 1.9 1.3.6 1.7-1 1.5 1.5-1 1.7.6 1.3 1.9.4v2.2l-1.9.4-.6 1.3 1 1.7-1.5 1.5-1.7-1-1.3.6-.4 1.9H6.9l-.4-1.9-1.3-.6-1.7 1-1.5-1.5 1-1.7-.6-1.3L.5 9.1V6.9l1.9-.4.6-1.3-1-1.7 1.5-1.5 1.7 1 1.3-.6z"/></svg>',
    close: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M2.47 2.47a.75.75 0 0 1 1.06 0L8 6.94l4.47-4.47a.75.75 0 1 1 1.06 1.06L9.06 8l4.47 4.47a.75.75 0 1 1-1.06 1.06L8 9.06l-4.47 4.47a.75.75 0 0 1-1.06-1.06L6.94 8 2.47 3.53a.75.75 0 0 1 0-1.06z"/></svg>',
    ext: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M6 1.5a1.5 1.5 0 0 1 3 0V3h3a1 1 0 0 1 1 1v3h-1.5a1.5 1.5 0 0 0 0 3H13v3a1 1 0 0 1-1 1H9v-1.5a1.5 1.5 0 0 0-3 0V14H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h3z"/></svg>',
    theme: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 1a7 7 0 1 0 0 14c.9 0 1.4-.6 1.4-1.3 0-.4-.2-.7-.4-1-.2-.3-.4-.6-.4-1 0-.7.6-1.3 1.3-1.3H11a4 4 0 0 0 4-4C15 3.6 11.9 1 8 1zM4.5 8a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm2-3a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm3 0a1 1 0 1 1 0-2 1 1 0 0 1 0 2zm2 3a1 1 0 1 1 0-2 1 1 0 0 1 0 2z"/></svg>',
    snip: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M5.3 3.3 1 8l4.3 4.7 1.1-1L3 8l3.4-3.7zm5.4 0-1.1 1L13 8l-3.4 3.7 1.1 1L15 8z"/></svg>',
    check: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M13.98 3.47a.75.75 0 0 1 0 1.06l-7.5 7.5a.75.75 0 0 1-1.06 0l-3.5-3.5a.75.75 0 1 1 1.06-1.06L5.95 10.44l6.97-6.97a.75.75 0 0 1 1.06 0z"/></svg>',
    back: '<svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor"><path d="M11.03.47a.75.75 0 0 1 0 1.06L4.56 8l6.47 6.47a.75.75 0 1 1-1.06 1.06L2.44 8 9.97.47a.75.75 0 0 1 1.06 0z"/></svg>',
    apps: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z"/></svg>',
    // shopping-bag style icon for the Marketplace button
    marketIcon: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 4.5V4a3 3 0 0 1 6 0v.5h2.25a.75.75 0 0 1 .75.7l.6 9a.75.75 0 0 1-.75.8H2.15a.75.75 0 0 1-.75-.8l.6-9a.75.75 0 0 1 .75-.7zm1.5 0h3V4a1.5 1.5 0 0 0-3 0zM3.45 6l-.5 7.5h10.1L12.55 6H11v1.25a.75.75 0 0 1-1.5 0V6h-3v1.25a.75.75 0 0 1-1.5 0V6z"/></svg>',
  };

  // ------------------------------------------------------------------ helpers
  const el = (tag, attrs = {}, ...kids) => {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === "on") for (const [ev, fn] of Object.entries(v)) n.addEventListener(ev, fn);
      else if (k === "class") n.className = v;
      else if (k === "html") n.innerHTML = v;
      else if (k === "style") n.style.cssText = v;
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const k of kids.flat(Infinity)) if (k !== null && k !== undefined && k !== false) n.append(k);
    return n;
  };
  const icon = (svg) => el("span", { html: svg, style: "display:inline-flex" });
  const hex = (v) => "#" + String(v || "000000").replace(/^#/, "").toLowerCase();
  const hue = (s) => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const match = (q, ...fields) => !q || fields.join(" ").toLowerCase().includes(q.toLowerCase());
  const lum = (h) => { const n = hex(h).slice(1); const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

  function mock(colors) {
    const c = (k, d) => hex((colors && colors[k]) || d);
    return el("div", { class: "zm-mock", style: `--m:${c("main", "121212")};--s:${c("sidebar", "000000")};--c:${c("card", "2a2a2a")};--t:${c("text", "ffffff")};--b:${c("button", "1ed760")};--p:${c("player", c("sidebar", "000000"))}` },
      el("i", { class: "t" }), el("i"), el("i", { class: "mn" }, el("b"), el("b"), el("b"), el("b"), el("b"), el("b")), el("i", { class: "r" }), el("i", { class: "p" }));
  }
  function themeArt(t, colors) {
    if (t && t.preview) return el("img", { src: t.preview, alt: "", loading: "lazy" });
    return mock(colors || (t && t.schemes && Object.values(t.schemes)[0]));
  }
  function dots(list, max = 6) {
    const shown = list.slice(0, max);
    return el("div", { class: "zm-dots" }, shown.map((c) => el("i", { style: "background:" + hex(c) })), list.length > max ? el("span", {}, "+" + (list.length - max)) : null);
  }
  async function copyText(text) {
    try { if (Z.Platform.ClipboardAPI) await Z.Platform.ClipboardAPI.copy(text); else await navigator.clipboard.writeText(text); return true; } catch { return false; }
  }

  // ------------------------------------------------------------------ state
  const st = { tab: "extensions", query: "", filter: "all", detail: null, editing: null, staleThemeJs: false,
    source: { extensions: "zest", themes: "zest", apps: "zest" }, community: {} };
  let page = null, body = null;
  const enabledExt = () => new Set(settings.enabledExtensions());
  const enabledSnips = () => new Set(settings.snippets());
  const communityExtKeys = () => Object.entries(Z.community.get().extensions).filter(([, x]) => x.enabled !== false).map(([k]) => k).sort().join("|");
  const extPending = () => [...enabledExt()].sort().join(",") !== [...Z.loaded.extensions].sort().join(",") || communityExtKeys() !== [...(Z.loaded.community || [])].sort().join("|");

  // ------------------------------------------------------------------ community (GitHub)
  // Same source as Spicetify's Marketplace: GitHub repos tagged spicetify-extensions /
  // spicetify-themes / spicetify-apps, each with a manifest.json. Cached for 12 hours.
  const TOPIC = { extensions: "spicetify-extensions", themes: "spicetify-themes", apps: "spicetify-apps" };
  const rawUrl = (base, p) => (!p ? "" : /^https?:\/\//.test(p) ? p : base + String(p).replace(/^\.?\//, ""));
  async function fetchCommunity(type, force) {
    const key = "zest:community-cache:" + type;
    try { const c = JSON.parse(localStorage.getItem(key) || "null"); if (!force && c && Date.now() - c.at < 12 * 3600e3 && c.items.length) return c.items; } catch {}
    const repos = [];
    for (let pg = 1; pg <= 2; pg++) {
      const r = await fetch(`https://api.github.com/search/repositories?q=topic:${TOPIC[type]}&sort=stars&order=desc&per_page=100&page=${pg}`);
      if (r.status === 403 || r.status === 429) throw new Error("GitHub is rate-limiting requests right now. Try again in a few minutes.");
      if (!r.ok) throw new Error("GitHub returned " + r.status);
      const j = await r.json();
      repos.push(...(j.items || []).filter((x) => !x.archived));
      if (!j.items || j.items.length < 100) break;
    }
    const items = [];
    let i = 0;
    const worker = async () => {
      while (i < repos.length) {
        const repo = repos[i++];
        const base = `https://raw.githubusercontent.com/${repo.full_name}/${repo.default_branch}/`;
        try {
          const res = await fetch(base + "manifest.json");
          if (!res.ok) continue;
          let mf = await res.json();
          for (const m of [].concat(mf)) {
            if (!m || !m.name) continue;
            if (type === "extensions" && !m.main) continue;
            if (type === "themes" && !m.usercss) continue;
            items.push({
              key: repo.full_name + "/" + m.name, name: String(m.name), description: String(m.description || repo.description || ""),
              author: (m.authors && m.authors[0] && m.authors[0].name) || repo.owner.login, stars: repo.stargazers_count, repo: repo.html_url,
              preview: rawUrl(base, m.preview), main: rawUrl(base, m.main), usercss: rawUrl(base, m.usercss), schemes: rawUrl(base, m.schemes),
              include: [].concat(m.include || []).map((p) => rawUrl(base, p)), tags: [].concat(m.tags || []).slice(0, 4).map(String),
            });
          }
        } catch {}
      }
    };
    await Promise.all(Array.from({ length: 8 }, worker));
    items.sort((a, b) => b.stars - a.stars);
    try { localStorage.setItem(key, JSON.stringify({ at: Date.now(), items })); } catch {}
    return items;
  }
  function loadCommunity(type, force) {
    const c = (st.community[type] ||= {});
    if (c.loading || (c.items && !force)) return;
    c.loading = true; c.error = null;
    fetchCommunity(type, force).then((items) => { c.items = items; }).catch((e) => { c.error = e.message || String(e); })
      .finally(() => { c.loading = false; if (page) render(); });
  }
  async function getText(url) { const r = await fetch(url); if (!r.ok) throw new Error("Download failed (" + r.status + "): " + url); return r.text(); }
  async function installCommunity(type, item, btn) {
    if (btn) { btn.disabled = true; btn.textContent = "Installing…"; }
    try {
      const c = Z.community.get();
      if (type === "extensions") {
        c.extensions[item.key] = { name: item.name, author: item.author, description: item.description, repo: item.repo, preview: item.preview, code: await getText(item.main), enabled: true, installedAt: Date.now() };
        Z.community.save(c);
        Z.toast("Installed " + item.name + ". Reload Spotify to start it.");
      } else if (type === "themes") {
        const css = await getText(item.usercss);
        const schemes = item.schemes ? Z.parseColorIni(await getText(item.schemes).catch(() => "")) : {};
        const include = [];
        for (const u of item.include) { try { include.push(await getText(u)); } catch {} }
        c.themes[item.key] = { name: item.name, author: item.author, description: item.description, repo: item.repo, preview: item.preview, css, schemes, include, installedAt: Date.now() };
        Z.community.save(c);
        useTheme("community:" + item.key, Object.keys(schemes)[0] || "");
        Z.toast("Installed and switched to " + item.name);
      }
    } catch (e) {
      Z.toast("Couldn't install " + item.name + ": " + (e.message || e), 5000);
    }
    render();
  }
  function removeCommunity(type, key) {
    const c = Z.community.get();
    if (type === "themes" && Z.loaded.theme === "community:" + key) useTheme("");
    delete c[type][key];
    Z.community.save(c);
    render();
  }
  const needsReload = () => extPending() || st.staleThemeJs;

  function useTheme(id, scheme) {
    settings.setTheme(id || "");
    settings.setScheme(scheme || "");
    if (Z.applyTheme(id || "", scheme || "")) st.staleThemeJs = true;
    else st.staleThemeJs = false;
    Z.applySnippets();
    render();
  }
  function setExt(id, on) {
    const s = enabledExt();
    on ? s.add(id) : s.delete(id);
    settings.setEnabledExtensions([...s]);
    render();
  }
  function setSnip(id, on) {
    const s = enabledSnips();
    on ? s.add(id) : s.delete(id);
    settings.setSnippets([...s]);
    Z.applySnippets();
    render();
  }

  // ------------------------------------------------------------------ cards
  function extCard(x) {
    const on = enabledExt().has(x.id);
    const h = hue(x.id);
    return el("div", { class: "zm-card" + (on ? " active" : "") },
      el("div", { class: "zm-art", style: `background:linear-gradient(135deg,hsl(${h} 65% 42%),hsl(${(h + 50) % 360} 70% 22%))` },
        x.icon || "\u{1F9E9}", on ? el("div", { class: "zm-badge", html: I.check + " Installed" }) : null),
      el("div", { class: "zm-body" },
        el("div", { class: "zm-name" }, x.name),
        el("div", { class: "zm-author" }, "by " + (x.author || "unknown")),
        el("div", { class: "zm-desc", title: x.description || "" }, x.description || ""),
        x.tags && x.tags.length ? el("div", { class: "zm-tags" }, x.tags.map((t) => el("span", { class: "zm-tag" }, t))) : null,
        el("div", { class: "zm-foot" },
          on ? el("button", { class: "zm-btn ghost", on: { click: () => setExt(x.id, false) } }, "Remove")
             : el("button", { class: "zm-btn", on: { click: () => setExt(x.id, true) } }, "Install"))));
  }

  function themeCard(t) {
    const active = Z.loaded.theme === t.id;
    const schemes = Object.values(t.schemes || {});
    return el("div", { class: "zm-card clickable" + (active ? " active" : ""), role: "button", tabindex: "0", "aria-label": t.name + " theme details",
      on: { click: (e) => { if (!e.target.closest("button")) { st.detail = t.id; render(true); } }, keydown: (e) => { if (e.key === "Enter") { st.detail = t.id; render(true); } } } },
      el("div", { class: "zm-art" }, themeArt(t), active ? el("div", { class: "zm-badge", html: I.check + " In use" }) : null),
      el("div", { class: "zm-body" },
        el("div", { class: "zm-name" }, t.name),
        el("div", { class: "zm-author" }, "by " + (t.author || "unknown")),
        el("div", { class: "zm-desc" }, t.description || ""),
        schemes.length ? dots(schemes.map((c) => c.button || c.main), 7) : null,
        el("div", { class: "zm-foot" },
          active ? el("button", { class: "zm-btn ghost", on: { click: () => useTheme("") } }, "Remove")
                 : el("button", { class: "zm-btn", on: { click: () => useTheme(t.id, Object.keys(t.schemes || {})[0] || "") } }, "Use theme"),
          el("button", { class: "zm-btn ghost", on: { click: () => { st.detail = t.id; render(true); } } }, schemes.length > 1 ? schemes.length + " color schemes" : "Details"))));
  }

  function snipCard(s) {
    const on = enabledSnips().has(s.id);
    return el("div", { class: "zm-card zm-snip" + (on ? " active" : "") },
      el("div", { class: "zm-snip-icon", html: I.snip }),
      el("div", { class: "zm-body" },
        el("div", { class: "zm-name" }, s.name),
        el("div", { class: "zm-desc" }, s.description || "")),
      el("button", { class: "zm-switch", role: "switch", "aria-checked": String(on), "aria-label": (on ? "Turn off " : "Turn on ") + s.name, on: { click: () => setSnip(s.id, !on) } }));
  }

  // ------------------------------------------------------------------ views
  function filterBar(total, shown, labels = ["All", "Installed", "Not installed"]) {
    const keys = ["all", "installed", "available"];
    return el("div", { class: "zm-bar" },
      keys.map((k, i) => el("button", { class: "zm-chip" + (st.filter === k ? " on" : ""), on: { click: () => { st.filter = k; render(); } } }, labels[i])),
      el("div", { class: "zm-results" }, shown === total ? total + " items" : shown + " of " + total));
  }
  const empty = (title, text, btn) => el("div", { class: "zm-empty" }, el("b", {}, title), text, btn ? el("div", { style: "margin-top:16px" }, btn) : null);

  function viewExtensions() {
    if (st.source.extensions === "community") return viewCommunity("extensions");
    const on = enabledExt();
    const list = manifest.extensions.filter((x) => match(st.query, x.name, x.description, (x.tags || []).join(" ")))
      .filter((x) => st.filter === "all" || (st.filter === "installed") === on.has(x.id));
    return [sourceSwitch("extensions"), filterBar(manifest.extensions.length, list.length),
      list.length ? el("div", { class: "zm-grid" }, list.map(extCard)) : empty("Nothing found", "Try a different search.")];
  }

  function viewThemes() {
    if (st.source.themes === "community") return viewCommunity("themes");
    const list = Z.allThemes().filter((t) => match(st.query, t.name, t.description, (t.tags || []).join(" "), Object.keys(t.schemes || {}).join(" ")));
    const cur = Z.loaded.theme;
    return [sourceSwitch("themes"), el("div", { class: "zm-bar" },
        el("button", { class: "zm-chip" + (!cur ? " on" : ""), on: { click: () => useTheme("") } }, "Spotify default look"),
        el("button", { class: "zm-chip", on: { click: () => openEditor(null) } }, "+ Make your own colors"),
        el("div", { class: "zm-results" }, list.length + " themes")),
      list.length ? el("div", { class: "zm-grid" }, list.map(themeCard)) : empty("Nothing found", "Try a different search.")];
  }

  function viewSnippets() {
    const on = enabledSnips();
    const list = manifest.snippets.filter((s) => match(st.query, s.name, s.description))
      .filter((s) => st.filter === "all" || (st.filter === "installed") === on.has(s.id));
    return [filterBar(manifest.snippets.length, list.length, ["All", "On", "Off"]),
      list.length ? el("div", { class: "zm-grid" }, list.map(snipCard)) : empty("Nothing found", "Try a different search.")];
  }

  function viewThemeDetail() {
    const t = Z.findTheme(st.detail);
    if (!t) { st.detail = null; return viewThemes(); }
    const active = Z.loaded.theme === t.id;
    const curScheme = active ? settings.scheme() || Object.keys(t.schemes || {})[0] : "";
    const schemeRow = (name, colors, label, extra) => el("button", { class: "zm-scheme" + (active && curScheme === name ? " on" : ""), on: { click: (e) => { if (!e.target.closest(".zm-mini")) useTheme(t.id, name); } } },
      dots([colors.main, colors.card || colors.main, colors.text || "ffffff", colors.button || "1ed760"], 4),
      el("b", {}, label || name),
      active && curScheme === name ? el("small", {}, "IN USE") : null,
      extra || null);
    const schemes = Object.entries(t.schemes || {});
    const customs = settings.customSchemes();
    const curColors = Z.schemeColors(t.id, curScheme) || (schemes[0] && schemes[0][1]);
    return [
      el("button", { class: "zm-back", html: I.back + " All themes", on: { click: () => { st.detail = null; render(true); } } }),
      el("div", { class: "zm-detail" },
        el("div", {}, el("div", { class: "zm-art" }, themeArt(t, curColors))),
        el("div", {},
          el("h2", {}, t.name),
          el("div", { class: "zm-author", style: "margin:6px 0 12px" }, "by " + (t.author || "unknown")),
          el("div", { class: "zm-desc" }, t.description || ""),
          t.tags && t.tags.length ? el("div", { class: "zm-tags", style: "margin-top:12px" }, t.tags.map((x) => el("span", { class: "zm-tag" }, x))) : null,
          el("div", { class: "zm-actions" },
            active ? el("button", { class: "zm-btn ghost", on: { click: () => useTheme("") } }, "Remove theme")
                   : el("button", { class: "zm-btn", on: { click: () => useTheme(t.id, schemes[0] ? schemes[0][0] : "") } }, "Use this theme"),
            el("button", { class: "zm-btn ghost", on: { click: () => openEditor(curColors, t.id) } }, "Make a color scheme")),
          t.customBackground ? bgPanel(t, active, schemes) : null,
          schemes.length ? [el("div", { class: "zm-section" }, "Color schemes · click one to try it"), el("div", { class: "zm-schemes" }, schemes.map(([n, c]) => schemeRow(n, c)))] : null,
          customs.length ? [el("div", { class: "zm-section" }, "Your color schemes"), el("div", { class: "zm-schemes" }, customs.map((c) => schemeRow("custom:" + c.name, c.colors, c.name,
            el("span", {}, el("span", { class: "zm-mini", role: "button", on: { click: () => openEditor(c.colors, t.id, c.name) } }, "Edit"))))) ] : null)),
    ];
  }

  // ---- Zest | Community switch
  function sourceSwitch(tab) {
    const cur = st.source[tab];
    const b = (id, label) => el("button", { class: "zm-seg" + (cur === id ? " on" : ""), "aria-pressed": String(cur === id),
      on: { click: () => { st.source[tab] = id; st.detail = null; st.filter = "all"; render(true); } } }, label);
    return el("div", { class: "zm-segs", role: "group", "aria-label": "Source" }, b("zest", "Zest"), b("community", "Community"));
  }

  function communityCard(type, item) {
    const c = Z.community.get();
    const installed = type === "themes" ? !!c.themes[item.key] : type === "extensions" ? !!c.extensions[item.key] : false;
    const active = type === "themes" && Z.loaded.theme === "community:" + item.key;
    const h = hue(item.key);
    const img = item.preview ? el("img", { src: item.preview, alt: "", loading: "lazy", on: { error: (e) => e.target.remove() } }) : null;
    let action;
    if (type === "apps") action = el("a", { class: "zm-btn ghost", href: item.repo, target: "_blank", rel: "noopener" }, "Get it on GitHub");
    else if (installed) action = el("button", { class: "zm-btn ghost", on: { click: () => removeCommunity(type, item.key) } }, "Remove");
    else action = el("button", { class: "zm-btn", on: { click: (e) => installCommunity(type, item, e.currentTarget) } }, "Install");
    return el("div", { class: "zm-card" + (installed ? " active" : "") },
      el("div", { class: "zm-art", style: `background:linear-gradient(135deg,hsl(${h} 45% 30%),hsl(${(h + 60) % 360} 50% 16%))` },
        el("span", { class: "zm-art-letter" }, (item.name[0] || "?").toUpperCase()), img,
        installed ? el("div", { class: "zm-badge", html: I.check + (active ? " In use" : " Installed") }) : null),
      el("div", { class: "zm-body" },
        el("div", { class: "zm-name" }, item.name),
        el("div", { class: "zm-author" }, "by " + item.author + "  ·  ★ " + (item.stars || 0)),
        el("div", { class: "zm-desc", title: item.description }, item.description),
        item.tags && item.tags.length ? el("div", { class: "zm-tags" }, item.tags.map((t) => el("span", { class: "zm-tag" }, t))) : null,
        el("div", { class: "zm-foot" }, action, type !== "apps" ? el("a", { class: "zm-btn ghost", href: item.repo, target: "_blank", rel: "noopener" }, "GitHub") : null)));
  }

  function viewCommunity(type) {
    const c = st.community[type] || {};
    if (!c.items && !c.loading && !c.error) loadCommunity(type);
    const note = el("div", { class: "zm-note" },
      el("b", {}, "Community add-ons are made by Spicetify users, not Zest. "),
      type === "apps"
        ? "Custom apps can't be installed from inside Spotify: download one from GitHub into your zest\\apps folder, then run Apply Zest."
        : "Installing one runs its code inside Spotify with your account, so only install what you trust. Zest supports most of Spicetify's features, but some add-ons may not work fully.");
    if (c.loading) return [sourceSwitch(type), note, empty("Loading from GitHub…", "This takes a few seconds the first time.")];
    if (c.error) return [sourceSwitch(type), note, empty("Couldn't load the community list", c.error, el("button", { class: "zm-btn", on: { click: () => loadCommunity(type, true) } }, "Try again"))];
    const inst = Z.community.get();
    const list = (c.items || []).filter((x) => match(st.query, x.name, x.description, x.author, (x.tags || []).join(" ")))
      .filter((x) => st.filter === "all" || (st.filter === "installed") === !!(inst[type] && inst[type][x.key]));
    return [sourceSwitch(type), note,
      type === "apps" ? el("div", { class: "zm-bar" }, el("div", { class: "zm-results" }, list.length + " apps")) : filterBar((c.items || []).length, list.length),
      list.length ? el("div", { class: "zm-grid" }, list.slice(0, 150).map((x) => communityCard(type, x))) : empty("Nothing found", "Try a different search."),
      el("div", { class: "zm-bar" }, el("button", { class: "zm-chip", on: { click: () => loadCommunity(type, true) } }, "Refresh list from GitHub"))];
  }

  function viewApps() {
    if (st.source.apps === "community") return viewCommunity("apps");
    const apps = Z.apps.list().filter((a) => match(st.query, a.name, a.description));
    return [sourceSwitch("apps"),
      el("div", { class: "zm-bar" }, el("div", { class: "zm-results" }, apps.length + " apps")),
      apps.length ? el("div", { class: "zm-grid" }, apps.map((a) => el("div", { class: "zm-card" },
        el("div", { class: "zm-art", style: `background:linear-gradient(135deg,hsl(${hue(a.id)} 60% 40%),hsl(${(hue(a.id) + 50) % 360} 65% 20%))` }, a.icon && !/</.test(a.icon) ? a.icon : "\u{1F4F1}"),
        el("div", { class: "zm-body" }, el("div", { class: "zm-name" }, a.name), el("div", { class: "zm-desc" }, a.description || ""),
          el("div", { class: "zm-foot" }, el("button", { class: "zm-btn", on: { click: () => openApp(a.id) } }, "Open"))))))
        : empty("No apps yet", "Custom apps go in your zest\\apps folder (Spicetify layout: index.js + manifest.json). Run Apply Zest after adding one.")];
  }

  // ---- "Your Background": pick a picture / GIF / video (or a link) and tune it
  function bgPanel(t, active, schemes) {
    const B = Z.live && Z.live.background;
    if (!B) return null;
    const s = B.settings();
    const ensureOn = () => { if (Z.loaded.theme !== t.id) useTheme(t.id, schemes[0] ? schemes[0][0] : ""); };
    const status = el("div", { class: "zm-author", style: "margin-top:4px" }, "Loading…");
    B.get().then((m) => { status.textContent = m ? (m.blob ? "Using: " + (m.name || "your file") : "Using a link: " + m.url) : "No picture yet. Choose one below."; });
    const file = el("input", { type: "file", accept: "image/*,video/mp4,video/webm", style: "display:none", "aria-label": "Choose a background file",
      on: { change: async (e) => { const f = e.target.files && e.target.files[0]; if (!f) return;
        if (f.size > 150 * 1024 * 1024) return Z.toast("That file is over 150 MB. Pick something smaller.");
        await B.setFile(f); ensureOn(); Z.toast("Background set: " + f.name); render(); } } });
    const url = el("input", { class: "zm-in", type: "url", placeholder: "https://…  (image, GIF, MP4 or WEBM link)", "aria-label": "Background link" });
    const slider = (label, key, min, max, unit) => {
      const val = el("b", {}, s[key] + unit);
      const r = el("input", { type: "range", min, max, value: s[key], "aria-label": label, style: "width:100%",
        on: { input: (e) => (val.textContent = e.target.value + unit), change: (e) => B.setSettings({ [key]: Number(e.target.value) }) } });
      return el("label", { class: "zm-field", style: "flex-direction:column;align-items:stretch;gap:6px" }, el("div", { style: "display:flex;justify-content:space-between" }, el("span", {}, label), val), r);
    };
    return el("div", { class: "zm-panel", style: "margin-top:20px" },
      el("h3", {}, "Your background"), status, file,
      el("div", { class: "zm-actions", style: "margin-top:4px" },
        el("button", { class: "zm-btn", on: { click: () => file.click() } }, "Choose picture, GIF or video"),
        el("button", { class: "zm-btn ghost", on: { click: async () => { await B.clear(); render(); Z.toast("Background removed"); } } }, "Remove")),
      el("div", { style: "display:flex;gap:8px;margin-top:6px" }, url,
        el("button", { class: "zm-btn ghost", on: { click: async () => { const u = url.value.trim(); if (!/^https?:\/\//i.test(u)) return Z.toast("Paste a full link starting with https://"); await B.setUrl(u); ensureOn(); Z.toast("Background set from link"); render(); } } }, "Use link")),
      el("div", { class: "zm-fields", style: "margin-top:8px" },
        slider("Blur", "blur", 0, 40, "px"), slider("Darken", "dim", 0, 90, "%"), slider("Panels see-through", "glass", 5, 90, "%")),
      el("p", {}, "Animated GIFs and videos keep playing. Your file stays on this computer."));
  }

  function viewInstalled() {
    const ext = manifest.extensions.filter((x) => enabledExt().has(x.id));
    const snips = manifest.snippets.filter((s) => enabledSnips().has(s.id));
    const t = Z.findTheme(Z.loaded.theme);
    const sch = settings.scheme();
    const row = (iconNode, name, desc, ...btns) => el("div", { class: "zm-row" }, iconNode, el("div", { class: "zm-rowtext" }, el("div", { class: "zm-name" }, name), el("div", { class: "zm-desc" }, desc)), ...btns);
    return [
      el("div", { class: "zm-section" }, "Theme"),
      el("div", { class: "zm-list" }, t
        ? row(el("div", { class: "zm-rowicon" }, themeArt(t)), t.name, (sch ? (sch.startsWith("custom:") ? sch.slice(7) + " (your scheme)" : sch) + " colors · " : "") + (t.description || ""),
            el("button", { class: "zm-btn ghost", on: { click: () => { st.tab = "themes"; st.detail = t.id; render(true); } } }, "Change"),
            el("button", { class: "zm-btn danger", on: { click: () => useTheme("") } }, "Remove"))
        : row(el("div", { class: "zm-rowicon", style: "background:var(--background-tinted-base)", html: I.theme }), "Spotify default look", "No theme installed.",
            el("button", { class: "zm-btn", on: { click: () => { st.tab = "themes"; render(true); } } }, "Browse themes"))),
      el("div", { class: "zm-section" }, "Extensions (" + ext.length + ")"),
      ext.length ? el("div", { class: "zm-list" }, ext.map((x) => row(el("div", { class: "zm-rowicon", style: `background:linear-gradient(135deg,hsl(${hue(x.id)} 65% 42%),hsl(${(hue(x.id) + 50) % 360} 70% 22%))` }, x.icon || "\u{1F9E9}"),
          x.name, x.description || "", el("button", { class: "zm-btn ghost", on: { click: () => setExt(x.id, false) } }, "Remove"))))
        : empty("No extensions installed", "Pick some from the Extensions tab.", el("button", { class: "zm-btn", on: { click: () => { st.tab = "extensions"; render(true); } } }, "Browse extensions")),
      (() => {
        const ce = Object.entries(Z.community.get().extensions);
        if (!ce.length) return null;
        return [el("div", { class: "zm-section" }, "Community extensions (" + ce.length + ")"),
          el("div", { class: "zm-list" }, ce.map(([k, x]) => row(el("div", { class: "zm-rowicon", style: `background:linear-gradient(135deg,hsl(${hue(k)} 45% 30%),hsl(${(hue(k) + 60) % 360} 50% 16%))` }, (x.name[0] || "?").toUpperCase()),
            x.name, "by " + (x.author || "unknown") + " · " + (x.description || ""),
            el("button", { class: "zm-btn ghost", on: { click: () => removeCommunity("extensions", k) } }, "Remove"))))];
      })(),
      (() => {
        const ct = Object.entries(Z.community.get().themes);
        if (!ct.length) return null;
        return [el("div", { class: "zm-section" }, "Community themes (" + ct.length + ")"),
          el("div", { class: "zm-list" }, ct.map(([k, x]) => row(el("div", { class: "zm-rowicon", style: "background:var(--background-tinted-base)" }, x.preview ? el("img", { src: x.preview, alt: "" }) : (x.name[0] || "?").toUpperCase()),
            x.name + (Z.loaded.theme === "community:" + k ? "  (in use)" : ""), "by " + (x.author || "unknown"),
            Z.loaded.theme === "community:" + k ? null : el("button", { class: "zm-btn ghost", on: { click: () => useTheme("community:" + k, Object.keys(x.schemes || {})[0] || "") } }, "Use"),
            el("button", { class: "zm-btn danger", on: { click: () => removeCommunity("themes", k) } }, "Remove"))))];
      })(),
      el("div", { class: "zm-section" }, "Snippets (" + snips.length + ")"),
      snips.length ? el("div", { class: "zm-list" }, snips.map((s) => row(el("div", { class: "zm-rowicon", style: "background:var(--background-tinted-base)", html: I.snip }), s.name, s.description || "",
          el("button", { class: "zm-switch", role: "switch", "aria-checked": "true", "aria-label": "Turn off " + s.name, on: { click: () => setSnip(s.id, false) } }))))
        : empty("No snippets on", "Snippets are small one-click tweaks.", el("button", { class: "zm-btn", on: { click: () => { st.tab = "snippets"; render(true); } } }, "Browse snippets")),
    ];
  }

  function viewSettings() {
    const box = el("textarea", { placeholder: "Paste exported Zest settings here", "aria-label": "Settings to import" });
    const exportAll = () => JSON.stringify({ zest: Z.version, extensions: settings.enabledExtensions(), theme: settings.theme(), scheme: settings.scheme(),
      snippets: settings.snippets(), customSchemes: settings.customSchemes() }, null, 2);
    const doImport = () => {
      try {
        const d = JSON.parse(box.value);
        if (Array.isArray(d.extensions)) settings.setEnabledExtensions(d.extensions.filter((id) => manifest.extensions.some((x) => x.id === id)));
        if (Array.isArray(d.snippets)) settings.setSnippets(d.snippets);
        if (Array.isArray(d.customSchemes)) settings.setCustomSchemes(d.customSchemes.filter((c) => c && c.name && c.colors));
        useTheme(typeof d.theme === "string" ? d.theme : "", typeof d.scheme === "string" ? d.scheme : "");
        Z.toast("Settings imported");
      } catch { Z.toast("That doesn't look like Zest settings"); }
    };
    const reset = () => {
      settings.setEnabledExtensions(["adblock"]); settings.setSnippets([]); useTheme("");
      Z.toast("Zest reset: only the ad blocker is on");
    };
    return el("div", { class: "zm-settings" },
      el("div", { class: "zm-panel" }, el("h3", {}, "Reload Spotify"), el("p", {}, "Extensions you install or remove take effect after a reload. Themes and snippets switch instantly."),
        el("div", {}, el("button", { class: "zm-btn", on: { click: () => location.reload() } }, "Reload now"))),
      el("div", { class: "zm-panel" }, el("h3", {}, "Back up your setup"), el("p", {}, "Copies which extensions, theme, scheme and snippets you use, plus your own color schemes. Paste it into Zest on another computer."),
        el("div", {}, el("button", { class: "zm-btn ghost", on: { click: async () => Z.toast((await copyText(exportAll())) ? "Settings copied" : "Couldn't copy") } }, "Copy settings"))),
      el("div", { class: "zm-panel" }, el("h3", {}, "Restore a backup"), box, el("div", {}, el("button", { class: "zm-btn ghost", on: { click: doImport } }, "Import"))),
      el("div", { class: "zm-panel" }, el("h3", {}, "Reset"), el("p", {}, "Turns everything off except the ad blocker and goes back to Spotify's normal look. Your own color schemes are kept."),
        el("div", {}, el("button", { class: "zm-btn danger", on: { click: reset } }, "Reset Zest"))),
      el("div", { class: "zm-panel" }, el("h3", {}, "Updates"),
        el("p", {}, upd.status === "dev" ? "This copy wasn't installed with the one-line installer, so it can't check GitHub for updates."
          : upd.status === "available" ? "A newer Zest is on GitHub" + (upd.latest.message ? ": “" + upd.latest.message + "”" : ".") + " Open PowerShell and type: zest update"
          : upd.status === "current" ? "You have the newest Zest."
          : upd.status === "error" ? "Couldn't check: " + upd.error : "Not checked yet."),
        el("div", { class: "zm-actions", style: "margin-top:0" },
          inst && inst.sha ? el("button", { class: "zm-btn ghost", on: { click: async (e) => { e.currentTarget.textContent = "Checking…"; await checkForUpdate(true); render(); Z.toast(upd.status === "available" ? "Update available" : upd.status === "current" ? "You're up to date" : "Couldn't check right now"); } } }, "Check for updates") : null,
          upd.status === "available" ? el("button", { class: "zm-btn", on: { click: async () => Z.toast((await copyText(UPDATE_CMD)) ? "Copied “zest update”. Paste it in PowerShell." : "Type: zest update", 4000) } }, "Copy update command") : null)),
      el("div", { class: "zm-panel" }, el("h3", {}, "About"),
        el("div", { class: "zm-kv" },
          el("span", {}, "Zest"), el("b", {}, Z.version + (inst && inst.sha ? " (" + inst.sha.slice(0, 7) + ")" : "")),
          el("span", {}, "Spotify"), el("b", {}, (Z.Platform && Z.Platform.version) || "unknown"),
          el("span", {}, "Spotify hook"), el("b", {}, globalThis.__zest_platform ? "connected" : "not connected"),
          el("span", {}, "Available"), el("b", {}, manifest.extensions.length + " extensions, " + manifest.themes.length + " themes, " + manifest.snippets.length + " snippets")),
        el("p", {}, "Add your own: a .js file in zest\\extensions, a theme folder (color.ini + user.css + theme.js) in zest\\themes, or a .css file in zest\\snippets. Then run Apply Zest.")));
  }

  // ------------------------------------------------------------------ color editor
  const SPOTIFY = { main: "121212", sidebar: "000000", player: "000000", card: "1f1f1f", highlight: "2a2a2a", text: "ffffff", subtext: "b3b3b3", button: "1ed760", "button-active": "3be477" };
  const FIELDS = [["main", "Background"], ["sidebar", "Outer background"], ["player", "Player bar"], ["card", "Cards & menus"], ["highlight", "Hover"],
    ["text", "Text"], ["subtext", "Secondary text"], ["button", "Accent"], ["button-active", "Accent hover"]];

  function openEditor(base, themeId, existingName) {
    const colors = { ...SPOTIFY };
    for (const [k] of FIELDS) if (base && base[k]) colors[k] = String(base[k]).replace(/^#/, "");
    st.editing = { colors, themeId: themeId !== undefined ? themeId : Z.loaded.theme, name: existingName || "My colors", original: existingName || null };
    Z.previewTheme(colors);
    render(true);
  }
  function closeEditor() { st.editing = null; Z.previewTheme(null); render(true); }

  function viewEditor() {
    const e = st.editing;
    const name = el("input", { class: "zm-in", value: e.name, maxlength: "40", "aria-label": "Scheme name", on: { input: (ev) => (e.name = ev.target.value) } });
    const fields = FIELDS.map(([k, label]) => {
      const hexIn = el("input", { class: "zm-in", value: hex(e.colors[k]), maxlength: "7", "aria-label": label + " hex code" });
      const pick = el("input", { type: "color", value: hex(e.colors[k]), "aria-label": label });
      const set = (v) => { e.colors[k] = v.replace(/^#/, ""); Z.previewTheme(e.colors); };
      pick.addEventListener("input", () => { hexIn.value = pick.value; set(pick.value); });
      hexIn.addEventListener("change", () => { const v = hex(hexIn.value.trim()); if (/^#[0-9a-f]{6}$/.test(v)) { pick.value = v; set(v); } else hexIn.value = pick.value; });
      return el("label", { class: "zm-field" }, pick, el("span", {}, label), hexIn);
    });
    const ini = el("textarea", { placeholder: "[MyScheme]\nmain = 121212\ntext = ffffff\nbutton = 1ed760", "aria-label": "color.ini to import" });
    const save = () => {
      const nm = (e.name || "").trim().replace(/[\[\]]/g, "") || "My colors";
      const list = settings.customSchemes().filter((c) => c.name !== nm && c.name !== e.original);
      list.push({ name: nm, colors: { ...e.colors } });
      settings.setCustomSchemes(list);
      st.editing = null;
      Z.previewTheme(null);
      useTheme(e.themeId || "", "custom:" + nm);
      Z.toast("Saved “" + nm + "”");
    };
    const del = () => {
      settings.setCustomSchemes(settings.customSchemes().filter((c) => c.name !== e.original));
      if (settings.scheme() === "custom:" + e.original) useTheme(Z.loaded.theme, "");
      closeEditor();
    };
    const t = Z.findTheme(e.themeId);
    return [
      el("button", { class: "zm-back", html: I.back + " Back", on: { click: closeEditor } }),
      el("div", { class: "zm-editor" },
        el("div", {},
          el("h2", { style: "font-size:28px;font-weight:900;margin:0 0 6px" }, e.original ? "Edit color scheme" : "Make a color scheme"),
          el("p", { class: "zm-desc", style: "-webkit-line-clamp:unset;margin:0 0 16px" }, "Changes show live across Spotify" + (t ? ", on top of the " + t.name + " theme." : ".")),
          el("div", { class: "zm-section", style: "margin-top:0" }, "Name"), name,
          el("div", { class: "zm-section" }, "Colors"), el("div", { class: "zm-fields" }, fields),
          el("div", { class: "zm-actions" },
            el("button", { class: "zm-btn", on: { click: save } }, "Save and use"),
            el("button", { class: "zm-btn ghost", on: { click: closeEditor } }, "Cancel"),
            e.original ? el("button", { class: "zm-btn danger", on: { click: del } }, "Delete") : null)),
        el("div", { class: "zm-panel" },
          el("h3", {}, "Import from color.ini"),
          el("p", {}, "Paste a [Scheme] section from any Spicetify-style color.ini."),
          ini,
          el("div", {}, el("button", { class: "zm-btn ghost", on: { click: () => {
            const schemes = Z.parseColorIni(ini.value); const first = Object.keys(schemes)[0];
            if (!first) return Z.toast("No colors found in that text");
            Object.assign(e.colors, schemes[first]); if (!e.original) e.name = first;
            Z.previewTheme(e.colors); render(true); Z.toast("Imported " + first);
          } } }, "Import")),
          el("h3", { style: "margin-top:8px" }, "Share"),
          el("p", {}, "Copy these colors as color.ini text to share or save into a theme folder."),
          el("div", {}, el("button", { class: "zm-btn ghost", on: { click: async () => Z.toast((await copyText(Z.toColorIni(e.name || "My colors", e.colors))) ? "color.ini copied" : "Couldn't copy") } }, "Copy as color.ini")))),
    ];
  }

  // ------------------------------------------------------------------ page
  const TABS = [["extensions", "Extensions", I.ext], ["themes", "Themes", I.theme], ["snippets", "Snippets", I.snip], ["apps", "Apps", I.apps], ["installed", "Installed", I.check]];
  function counts() {
    const c = Z.community.get();
    return { extensions: manifest.extensions.length, themes: Z.allThemes().length, snippets: manifest.snippets.length, apps: Z.apps.list().length,
      installed: enabledExt().size + enabledSnips().size + (Z.loaded.theme ? 1 : 0) + Object.keys(c.extensions).length + Object.keys(c.themes).length };
  }

  // ------------------------------------------------------------------ custom app pages
  let appPage = null;
  async function openApp(id) {
    const app = Z.apps.list().find((a) => a.id === id);
    if (!app) return;
    close();
    closeApp();
    const host = document.getElementById("main-view") || document.body;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    const mount = el("div", { class: "zm-app-mount" });
    appPage = el("div", { id: "zest-app", class: "zm-apppage", role: "region", "aria-label": app.name },
      el("div", { class: "zm-apphead" }, el("b", {}, app.name), el("button", { class: "zm-iconbtn", title: "Close", "aria-label": "Close " + app.name, html: I.close, on: { click: closeApp } })),
      mount);
    host.appendChild(appPage);
    try {
      const S = window.Spicetify;
      await new Promise((ok) => (S && S.React ? ok() : S.Events.webpackLoaded.on(ok)));
      const render = await Z.apps.load(app);
      const root = S.ReactDOM.createRoot(mount);
      root.render(S.React.createElement(render));
      appPage._root = root;
    } catch (e) {
      mount.append(empty("This app couldn't start", e.message || String(e)));
    }
  }
  function closeApp() {
    if (!appPage) return;
    try { appPage._root && appPage._root.unmount(); } catch {}
    appPage.remove();
    appPage = null;
  }
  Z.openApp = openApp;

  function render(toTop) {
    if (!page) return;
    // readable text on the accent color, whatever theme is active
    const acc = getComputedStyle(document.documentElement).getPropertyValue("--essential-bright-accent").trim() || "#1ed760";
    page.style.setProperty("--zm-on-accent", /^#[0-9a-f]{6}$/i.test(acc) && lum(acc) < 0.4 ? "#fff" : "#000");
    const scroll = page.scrollTop;
    const c = counts();
    body.textContent = "";
    const parts = [
      el("div", { class: "zm-tabs", role: "tablist" }, TABS.map(([id, label, svg]) =>
        el("button", { class: "zm-tab", role: "tab", "aria-selected": String(st.tab === id && !st.editing), on: { click: () => { st.tab = id; st.detail = null; st.filter = "all"; if (st.editing) closeEditor(); else render(true); } } },
          icon(svg), label, el("span", { class: "zm-count" }, String(c[id]))))),
      needsReload() ? el("div", { class: "zm-banner", role: "status" }, el("span", {}, extPending() ? "Reload Spotify to finish installing or removing extensions." : "Reload Spotify to fully remove the previous theme's effects."),
        el("button", { on: { click: () => location.reload() } }, "Reload now")) : null,
      upd.status === "available" ? el("div", { class: "zm-banner", role: "status", style: "background:#3ddc84;color:#000" },
        el("span", {}, "Zest update available" + (upd.latest.message ? ": “" + upd.latest.message + "”" : "") + ". Open PowerShell and type: zest update"),
        el("button", { style: "background:#000;color:#3ddc84", on: { click: async () => Z.toast((await copyText(UPDATE_CMD)) ? "Copied “zest update”. Paste it in PowerShell." : "Type: zest update", 4000) } }, "Copy command")) : null,
      st.editing ? viewEditor()
        : st.tab === "settings" ? viewSettings()
        : st.tab === "themes" ? (st.detail ? viewThemeDetail() : viewThemes())
        : st.tab === "snippets" ? viewSnippets()
        : st.tab === "apps" ? viewApps()
        : st.tab === "installed" ? viewInstalled()
        : viewExtensions()];
    for (const p of parts.flat(Infinity)) if (p) body.append(p);
    page.querySelector(".zm-iconbtn.settings").classList.toggle("on", st.tab === "settings");
    page.scrollTop = toTop ? 0 : scroll;
  }

  function onKey(e) { if (e.key === "Escape" && page) { e.stopPropagation(); if (st.editing) closeEditor(); else if (st.detail) { st.detail = null; render(true); } else close(); } }

  function close() {
    if (!page) return;
    if (st.editing) { st.editing = null; Z.previewTheme(null); }
    page.remove();
    page = body = null;
    document.removeEventListener("keydown", onKey, true);
    const btn = document.getElementById("zest-btn");
    if (btn) btn.classList.remove("on");
  }

  function open(tab) {
    if (page) { if (!tab) return close(); st.tab = tab; render(true); return; }
    const host = document.getElementById("main-view") || document.body;
    if (getComputedStyle(host).position === "static") host.style.position = "relative";
    if (tab) st.tab = tab;
    const search = el("input", { type: "search", placeholder: "Search extensions, themes, snippets", "aria-label": "Search the Marketplace", value: st.query,
      on: { input: (e) => { st.query = e.target.value; if (st.detail) st.detail = null; render(true); } } });
    page = el("div", { id: "zest-market", role: "region", "aria-label": "Zest Marketplace" },
      el("div", { class: "zm-wrap" },
        el("div", { class: "zm-head" },
          el("div", { class: "zm-logo", html: I.logo }),
          el("div", { class: "zm-title" }, el("h1", {}, "Marketplace"), el("p", {}, "Extensions, themes and snippets for Spotify")),
          el("div", { class: "zm-tools" },
            el("label", { class: "zm-search" }, icon(I.search), search),
            el("button", { class: "zm-iconbtn settings", title: "Settings", "aria-label": "Settings", html: I.gear, on: { click: () => { st.tab = st.tab === "settings" ? "extensions" : "settings"; st.detail = null; if (st.editing) closeEditor(); else render(true); } } }),
            el("button", { class: "zm-iconbtn", title: "Close (Esc)", "aria-label": "Close Marketplace", html: I.close, on: { click: close } }))),
        (body = el("div", {}))));
    host.appendChild(page);
    document.addEventListener("keydown", onKey, true);
    const btn = document.getElementById("zest-btn");
    if (btn) btn.classList.add("on");
    render(true);
  }

  // ------------------------------------------------------------------ update check
  // install.ps1 saves which GitHub commit is installed; here we ask GitHub (at most every
  // 6 hours) for the newest one and tell the user to run "zest update" when it differs.
  const UPD_KEY = "zest:update-check", DISMISS_KEY = "zest:update-dismissed";
  const inst = manifest.install || null;
  const upd = { status: inst && inst.sha ? "unknown" : "dev", latest: null, error: "" };
  async function checkForUpdate(force) {
    if (!inst || !inst.sha || !inst.repo) { upd.status = "dev"; return upd; }
    let c = null;
    try { c = JSON.parse(localStorage.getItem(UPD_KEY) || "null"); } catch {}
    if (force || !c || Date.now() - c.at > 6 * 3600e3) {
      try {
        const r = await fetch(`https://api.github.com/repos/${inst.repo}/commits/${inst.branch || "main"}`, { cache: "no-store" });
        if (!r.ok) throw new Error(r.status === 403 ? "GitHub is busy, try again later" : "GitHub returned " + r.status);
        const j = await r.json();
        c = { at: Date.now(), sha: j.sha, message: String((j.commit && j.commit.message) || "").split("\n")[0], date: j.commit && j.commit.committer && j.commit.committer.date };
        localStorage.setItem(UPD_KEY, JSON.stringify(c));
      } catch (e) { upd.status = "error"; upd.error = e.message || String(e); return upd; }
    }
    upd.latest = c;
    upd.status = c.sha === inst.sha ? "current" : "available";
    const b = document.getElementById("zest-btn");
    if (b) b.classList.toggle("zm-has-update", upd.status === "available");
    return upd;
  }
  const UPDATE_CMD = "zest update";
  function showUpdateNotice() {
    if (document.getElementById("zest-update")) return;
    const box = el("div", { id: "zest-update", role: "status" },
      el("div", { class: "zu-icon", html: I.logo }),
      el("div", { class: "zu-text", title: upd.latest.message ? "What's new: " + upd.latest.message : "" },
        el("b", {}, "Zest update available"),
        el("span", {}, "Open PowerShell and type ", el("code", {}, UPDATE_CMD))),
      el("button", { class: "zu-btn", on: { click: async () => { Z.toast((await copyText(UPDATE_CMD)) ? "Copied “" + UPDATE_CMD + "”. Paste it in PowerShell." : "Type: " + UPDATE_CMD, 4000); } } }, "Copy command"),
      el("button", { class: "zu-later", on: { click: () => { localStorage.setItem(DISMISS_KEY, upd.latest.sha); box.remove(); } } }, "Later"));
    document.body.append(box);
  }
  const updateCss = `
#zest-update{position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:10040;display:flex;align-items:center;gap:12px;max-width:min(760px,92vw);padding:8px 8px 8px 10px;
  border-radius:999px;background:rgba(14,14,18,.92);color:#fff;-webkit-backdrop-filter:blur(20px);backdrop-filter:blur(20px);border:1px solid rgba(255,255,255,.14);
  box-shadow:0 14px 40px rgba(0,0,0,.5);font-family:inherit;animation:zu-in .45s cubic-bezier(.22,1,.36,1)}
@keyframes zu-in{from{opacity:0;transform:translate(-50%,-14px)}}
#zest-update .zu-icon{width:34px;height:34px;flex:0 0 auto;border-radius:50%;display:flex;align-items:center;justify-content:center;color:#0b1a07;background:linear-gradient(135deg,#c6f36b,#3ddc84)}
#zest-update .zu-icon svg{width:16px;height:16px}
#zest-update .zu-text{display:flex;flex-direction:column;min-width:0;font-size:12.5px;line-height:1.35}
#zest-update .zu-text b{font-size:13.5px}
#zest-update .zu-text span{color:rgba(255,255,255,.72);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#zest-update code{font-family:Consolas,monospace;font-weight:700;color:#fff;background:rgba(255,255,255,.12);padding:1px 6px;border-radius:5px}
#zest-update .zu-btn{flex:0 0 auto;border:0;border-radius:999px;padding:8px 14px;font-family:inherit;font-weight:800;font-size:12.5px;cursor:pointer;background:#3ddc84;color:#000}
#zest-update .zu-later{flex:0 0 auto;border:0;border-radius:999px;padding:8px 12px;font-family:inherit;font-weight:700;font-size:12.5px;cursor:pointer;background:none;color:rgba(255,255,255,.7)}
#zest-update .zu-later:hover{color:#fff}
#zest-btn.zm-has-update::before{content:"";position:absolute;top:6px;right:6px;width:9px;height:9px;border-radius:50%;background:#3ddc84;box-shadow:0 0 0 2px var(--background-base,#121212)}`;
  Z.updates = { check: checkForUpdate, state: () => upd, show: showUpdateNotice };

  // ------------------------------------------------------------------ boot
  function start() {
    // The Marketplace button sits right next to Spotify's Home button, same size, like Spicetify's.
    // It lights up in the accent color while the Marketplace is open.
    const btnCss = `
#zest-btn.on{color:var(--essential-bright-accent,#1ed760) !important;background:var(--background-elevated-highlight,#2a2a2a) !important}
#zest-btn.on::after{content:"";position:absolute;bottom:5px;left:50%;width:5px;height:5px;margin-left:-2.5px;border-radius:50%;background:currentColor}`;
    document.head.append(el("style", { id: "zest-market-style" }, css + btnCss + updateCss));
    // check for a newer Zest a little after Spotify has started, then every 6 hours
    const runCheck = async () => {
      const u = await checkForUpdate();
      if (u.status === "available" && localStorage.getItem(DISMISS_KEY) !== u.latest.sha) showUpdateNotice();
      if (page) render();
    };
    setTimeout(runCheck, 15000);
    setInterval(runCheck, 6 * 3600e3);
    Z.topbar.add({ id: "zest-btn", title: "Marketplace (Ctrl+Alt+Z)", svg: I.marketIcon, placement: "nav", onClick: () => open() });
    // one button per custom app, next to the Marketplace
    for (const a of Z.apps.list()) {
      const svg = a.icon && /<svg/i.test(a.icon) ? a.icon : I.apps;
      Z.topbar.add({ id: "zest-app-" + a.id, title: a.name, svg, placement: "nav", onClick: () => (appPage ? closeApp() : openApp(a.id)) });
    }
    document.addEventListener("keydown", (e) => {
      if (e.ctrlKey && e.altKey && (e.key === "z" || e.key === "Z")) { e.preventDefault(); open(); }
    });
    // leave the page when Spotify navigates somewhere else
    Z.ready.then((P) => { try { P.History && P.History.listen && P.History.listen(() => { close(); closeApp(); }); } catch {} });
  }
  Z.Marketplace = { open, close, render };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
