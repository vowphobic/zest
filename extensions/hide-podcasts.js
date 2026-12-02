// @name Hide Podcasts & Audiobooks
// @description Removes the Podcasts and Audiobooks filters and any podcast or audiobook rows from Home.
// @author Zest
// @icon 🙈
// @tags Clean up, Home
(function ZestHidePodcasts() {
  const CHIP = /^(Podcasts|Audiobooks)$/;
  const SHELF = /podcast|episode|audiobook|\bshows?\b/i;
  const hide = (el) => { if (el && el.style.display !== "none") el.style.display = "none"; };
  let queued = false;
  const sweep = () => {
    queued = false;
    for (const b of document.querySelectorAll('[role="checkbox"]')) if (CHIP.test(b.textContent.trim())) hide(b.parentElement && b.parentElement.children.length === 1 ? b.parentElement : b);
    for (const sec of document.querySelectorAll('section[data-testid="component-shelf"]')) {
      const label = (sec.getAttribute("aria-label") || "") + " " + ((sec.querySelector("h2") || {}).textContent || "");
      if (SHELF.test(label)) hide(sec.parentElement && sec.parentElement.children.length === 1 ? sec.parentElement : sec);
    }
  };
  const start = () => {
    new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(sweep); } })
      .observe(document.body, { childList: true, subtree: true });
    sweep();
  };
  if (document.body) start(); else document.addEventListener("DOMContentLoaded", start);
})();
