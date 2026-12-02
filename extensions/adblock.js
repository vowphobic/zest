// @name Ad Blocker
// @description Blocks audio, video, banner and home-page ads, and hides "Upgrade" buttons.
// @author Zest
// @icon 🛡️
// @tags Essentials, Ads
//
// Blocks Spotify desktop ads in four layers:
//   1. tells Spotify's core the account has no ads (product state ads=0), and keeps it that way
//   2. switches off every in-app ad manager and stops them from switching back on
//   3. clears + mutes all ad slots (audio, podcast, video, home, banners)
//   4. blocks ad network requests and hides any ad/upsell UI that still renders
(async function ZestAdblock() {
  // --- 4b. CSS goes in first so nothing flashes on screen while we wait for the platform.
  const style = document.createElement("style");
  style.id = "zest-adblock";
  style.textContent = [
    '[data-testid="home-ads-container"]', '[data-testid="home-ad-card"]',
    '[data-testid="embedded-ad"]', '[data-testid="embedded-ad-carousel"]', '[data-testid="embedded-ad-html-display"]',
    '[data-testid="ad-companion-card"]', '[data-testid="canvas-ad-container"]', '[data-testid="video-player-ad-wrapper"]',
    '[data-testid="scroll-card-ad"]', '[data-testid="survey-ad"]', '[data-testid="leavebehind-advertiser"]',
    '[data-testid="sponsored-recommendation-modal-trigger"]', '[data-testid="upgrade-button"]',
    '[data-testid="upsell-download-app-button"]', '.main-leaderboardComponent-container', 'iframe[src*="leaderboard"]',
  ].join(",") + "{display:none !important}";
  (document.head || document.documentElement).appendChild(style);

  // --- 4a. Network: drop requests to ad endpoints.
  const AD_URL = /\/ads\/|\/ad-logic\/|\/ads-[a-z-]+\/|adeventtracker|doubleclick\.net|googlesyndication|\/pagead\//i;
  const realFetch = window.fetch;
  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : input && input.url;
    if (url && AD_URL.test(url)) return Promise.resolve(new Response("{}", { status: 200, headers: { "content-type": "application/json" } }));
    return realFetch.apply(this, arguments);
  };

  const P = await Zest.ready;
  const log = (...a) => Zest.log("adblock:", ...a);
  const noop = () => {};
  const asyncNoop = async () => {};
  const tryRun = (label, fn) => { try { const r = fn(); if (r && r.catch) r.catch((e) => log(label, "failed", e?.message || e)); } catch (e) { log(label, "failed", e?.message || e); } };

  // --- 1. Product state: ads = "0".
  const ps = P.ProductStateAPI;
  const psApi = ps && ps.productStateApi;
  const forceNoAds = () => psApi && tryRun("ads override", () => psApi.putOverridesValues({ pairs: { ads: "0" } }));
  forceNoAds();
  if (ps && ps.subValues) ps.subValues((v) => { if (v && v.ads !== undefined && v.ads !== "0") { log("ads flag flipped back on, forcing off"); forceNoAds(); } });

  // --- 2. Ad managers.
  const am = await P.AdManagers;
  if (am) {
    const kill = (obj, label, disableName = "disable", enableNames = ["enable"]) => {
      if (!obj) return;
      if (typeof obj[disableName] === "function") tryRun(label + "." + disableName, () => obj[disableName]());
      for (const n of enableNames) if (typeof obj[n] === "function") obj[n] = asyncNoop;
    };
    kill(am.audio, "audio");
    kill(am.inStreamApi, "inStream");
    kill(am.vto && am.vto.manager, "videoTakeover");
    kill(am.embeddedAd && am.embeddedAd.embeddedAdManager, "embeddedAd");
    kill(am.leaderboard, "leaderboard", "disableLeaderboard", ["enableLeaderboard", "fetchAndDisplayLeaderboard", "refreshLeaderboard", "renderLeaderboard"]);
    if (am.home) am.home.fetchHomeAd = async () => null;
    if (am.embeddedAd && am.embeddedAd.embeddedAdManager) am.embeddedAd.embeddedAdManager.fetchAd = async () => null;
    if (am.embeddedPlaylist && am.embeddedPlaylist.embeddedPlaylistManager) am.embeddedPlaylist.embeddedPlaylistManager.fetchAd = async () => null;

    // --- 3. Ad slots in the core.
    const core = am.inStreamApi && am.inStreamApi.adsCoreConnector;
    if (core) {
      const SLOTS = ["stream", "preroll", "hpto", "leaderboard", "embedded-npv", "embedded-playlist", "embedded-playlist-leavebehind",
        "podcast-preroll", "podcast-postroll", "podcast-midroll-1", "podcast-midroll-2", "podcast-midroll-3", "podcast-midroll-4",
        "podcast-midroll-5", "podcast-creator-sponsorship-1", "podcast-creator-sponsorship-2"];
      const clearAll = () => SLOTS.forEach((s) => tryRun("clear " + s, () => core.clearSlot(s)));
      clearAll();
      const dead = { cancel: noop };
      core.subscribeToSlot = (slot) => { tryRun("clear " + slot, () => core.clearSlot(slot)); return dead; };
      core.subscribeToInStreamAds = () => dead;
      core.triggerSlot = asyncNoop;
      core.fetchSlot = asyncNoop;
      core.enableSlot = asyncNoop;
      setInterval(clearAll, 60_000); // belt and braces: wipe anything queued since
    }
  }

  log("active");
})();
