// LULL theme: cards tilt toward the mouse (like Lull's widget cards). Only while LULL is active.
(function LullTheme() {
  const MAX = 7; // degrees
  let card = null;
  const on = () => document.documentElement.getAttribute("data-zest-theme") === "lull";
  document.addEventListener("mousemove", (e) => {
    if (!on()) return;
    const c = e.target instanceof Element ? e.target.closest('#main-view [role="group"]') : null;
    if (card && card !== c) { card.style.transform = ""; card = null; }
    if (!c) return;
    card = c;
    const r = c.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    c.style.transform = `perspective(700px) rotateX(${(-y * MAX).toFixed(2)}deg) rotateY(${(x * MAX).toFixed(2)}deg) translateY(-3px)`;
  }, { passive: true });
  document.addEventListener("mouseleave", () => { if (card) { card.style.transform = ""; card = null; } });
})();
