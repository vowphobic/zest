// @name Volume Booster
// @description Makes Spotify louder than 100%, up to about 4x. Click the BOOST button by the volume slider (or Ctrl+Alt+Up / Down). Careful with headphones.
// @author Zest
// @icon 🔊
// @tags Volume, Audio
(async function ZestVolumeBooster() {
  const P = await Zest.ready;
  const eq = P.EqualizerAPI;
  if (!eq || !eq.getFilters || !eq.setFilterGain) return Zest.log("volume-booster: Spotify's equalizer isn't available");

  // Spotify's equalizer bands go up to +12 dB each. Raising every band raises the whole song.
  // Your own EQ settings are saved first and put back when the boost is turned off.
  const LEVELS = [{ db: 0, label: "1x" }, { db: 3.5, label: "1.5x" }, { db: 6, label: "2x" }, { db: 9.5, label: "3x" }, { db: 12, label: "4x" }];
  const KEY = "zest:booster";
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || "null") || { level: 0 }; } catch { return { level: 0 }; } };
  const save = (s) => localStorage.setItem(KEY, JSON.stringify(s));
  let state = read();

  async function filters() { const f = await eq.getFilters(); return Array.isArray(f) ? f : eq.filters || []; }
  // whether the user's equalizer is switched on (Spotify reports it through a subscription)
  let eqEnabled = null;
  try { eq.subscribeToEnabledState((v) => { eqEnabled = typeof v === "object" && v !== null ? !!(v.enabled ?? v.value ?? v.data) : !!v; }); } catch {}

  async function apply(level) {
    level = Math.max(0, Math.min(LEVELS.length - 1, level));
    const fs = await filters();
    if (!state.orig && level > 0) {
      // remember the user's own EQ before the first boost
      state.orig = fs.map((f) => ({ key: f.key, gain: f.gain }));
      state.origEnabled = eqEnabled === null ? true : eqEnabled; // unknown -> leave it on afterwards (never switch the user's EQ off by mistake)
    }
    if (level === 0) {
      if (state.orig) for (const f of state.orig) await eq.setFilterGain(f.key, f.gain);
      if (state.orig && state.origEnabled === false && eq.setEnabledState) await eq.setEnabledState(false);
      state = { level: 0 };
    } else {
      const add = LEVELS[level].db;
      if (eq.setEnabledState) await eq.setEnabledState(true);
      for (const f of state.orig) await eq.setFilterGain(f.key, Math.min(12, Math.max(-12, f.gain + add)));
      state.level = level;
    }
    save(state);
    paint();
  }

  // ---- BOOST button next to the volume slider
  const btn = document.createElement("button");
  btn.id = "zest-boost";
  btn.title = "Volume Booster (Ctrl+Alt+Up / Down)";
  const st = document.createElement("style");
  st.textContent = `#zest-boost{height:24px;min-width:44px;margin-right:6px;padding:0 8px;border:0;border-radius:999px;font:800 11px/1 inherit;font-family:inherit;letter-spacing:.04em;cursor:pointer;
    color:var(--text-subdued,#b3b3b3);background:var(--background-tinted-base,#ffffff1a)}
  #zest-boost:hover{color:var(--text-base,#fff)}
  #zest-boost.on{color:#000;background:linear-gradient(90deg,#ffb800,#ff4d2e);box-shadow:0 0 14px rgba(255,90,40,.55)}`;
  document.head.appendChild(st);
  function paint() {
    const L = LEVELS[state.level || 0];
    btn.textContent = state.level ? "BOOST " + L.label : "BOOST";
    btn.classList.toggle("on", !!state.level);
    btn.setAttribute("aria-label", "Volume boost: " + (state.level ? L.label + " louder" : "off"));
  }
  btn.addEventListener("click", () => step(+1, true));
  function attach() {
    if (btn.isConnected) return;
    const vol = document.querySelector('aside[data-testid="now-playing-bar"] [data-testid="volume-bar"]');
    if (vol && vol.parentElement) vol.parentElement.insertBefore(btn, vol);
  }
  let queued = false;
  new MutationObserver(() => { if (queued || btn.isConnected) return; queued = true; requestAnimationFrame(() => { queued = false; attach(); }); })
    .observe(document.body, { childList: true, subtree: true });
  attach(); paint();

  async function step(dir, wrap) {
    let next = (state.level || 0) + dir;
    if (wrap && next >= LEVELS.length) next = 0;
    next = Math.max(0, Math.min(LEVELS.length - 1, next));
    await apply(next);
    const L = LEVELS[next];
    Zest.toast(next ? "Volume boost " + L.label + " (+" + L.db + " dB). Turn your volume down first if you use headphones." : "Volume boost off (your EQ is back)", 3500);
  }
  window.addEventListener("keydown", (e) => {
    if (!e.ctrlKey || !e.altKey || e.shiftKey || (e.code !== "ArrowUp" && e.code !== "ArrowDown")) return;
    e.preventDefault(); e.stopPropagation();
    step(e.code === "ArrowUp" ? 1 : -1, false);
  }, true);

  // re-apply a saved boost after Spotify restarts (gains are stored by Spotify, this just keeps the label right)
  paint();
  Zest.VolumeBooster = { apply, levels: LEVELS, state: () => state };
})();
