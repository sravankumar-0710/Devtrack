/**
 * Global scroll-triggered spring-pop reveal for all cards & page sections.
 * Matches AnimatedList's spring pop feel across every view with zero dependencies.
 */
const REVEAL_SELECTOR = ".card, .page-header, [data-reveal]";
const STAGGER_MS = 55;

export function initScrollReveal() {
  if (typeof window === "undefined") return () => {};
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduced || typeof IntersectionObserver === "undefined") return () => {};

  const seen = new WeakSet();

  const io = new IntersectionObserver(
    (entries) => {
      let batchOrder = 0;
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        const el = entry.target;
        const delay = Math.min(batchOrder++ * STAGGER_MS, 280);
        el.style.setProperty("--sr-delay", `${delay}ms`);
        el.dataset.scrollReveal = "in";
        io.unobserve(el);
      });
    },
    { threshold: 0.06, rootMargin: "0px 0px -20px 0px" }
  );

  const register = (root) => {
    if (!root || !(root instanceof Element || root instanceof Document)) return;
    const candidates = root.querySelectorAll(REVEAL_SELECTOR);
    const list = root instanceof Element && root.matches(REVEAL_SELECTOR)
      ? [root, ...candidates]
      : [...candidates];

    list.forEach((el) => {
      if (seen.has(el)) return;
      // Skip cards already animated by MagicBento or inside horizontal planners/modals
      if (el.closest(".magic-bento") || el.closest(".planner-hscroll")) return;
      seen.add(el);
      el.dataset.scrollReveal = "pending";
      io.observe(el);
    });
  };

  register(document.body);

  let scanRaf = 0;
  const pending = new Set();

  const mo = new MutationObserver((mutations) => {
    let added = false;
    for (let i = 0; i < mutations.length; i++) {
      const nodes = mutations[i].addedNodes;
      for (let j = 0; j < nodes.length; j++) {
        const node = nodes[j];
        if (node instanceof Element) {
          pending.add(node);
          added = true;
        }
      }
    }
    if (!added || scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      pending.forEach((node) => register(node));
      pending.clear();
    });
  });

  mo.observe(document.body, { childList: true, subtree: true });

  return () => {
    cancelAnimationFrame(scanRaf);
    io.disconnect();
    mo.disconnect();
  };
}
