/**
 * Lightweight MagicBento monochrome cursor spotlight & neighboring edge glow
 * for non-Dashboard views. Uses proximity culling + dirty-checked CSS writes
 * + rAF-batched MutationObserver for 60fps scrolling and zero idle overhead.
 */
export function initMagicCardGlow() {
  if (typeof window === "undefined") return () => {};
  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return () => {};

  const SPOT_SIZE = 120;
  const BORDER_SIZE = 96;
  const REACH_MARGIN = BORDER_SIZE + 60;

  const cards = new Set();
  const written = new WeakMap();
  const pointer = { x: -1e5, y: -1e5, inside: false };
  const light = { x: -1e5, y: -1e5, near: 0, ready: false };
  let raf = 0;
  let scanRaf = 0;
  let last = 0;
  let dirty = true;
  let rectMap = new Map();
  const pendingRoots = new Set();

  const TARGET_SELECTOR = ".card";

  const setVar = (card, name, value) => {
    let cache = written.get(card);
    if (!cache) {
      cache = {};
      written.set(card, cache);
    }
    if (cache[name] === value) return;
    cache[name] = value;
    card.style.setProperty(name, value);
  };

  const registerCard = (el) => {
    if (!(el instanceof Element)) return;
    if (!el.matches(TARGET_SELECTOR) || el.closest(".magic-bento") || el.dataset.magicGlow) return;
    el.dataset.magicGlow = "true";
    el.style.setProperty("--mg-spot-size", `${SPOT_SIZE}px`);
    el.style.setProperty("--mg-border-size", `${BORDER_SIZE}px`);
    cards.add(el);
    dirty = true;
  };

  const scan = (root) => {
    if (!root || !(root instanceof Element || root instanceof Document)) return;
    if (root instanceof Element && root.matches(TARGET_SELECTOR)) registerCard(root);
    if (root.firstElementChild || root instanceof Document) {
      root.querySelectorAll?.(TARGET_SELECTOR).forEach(registerCard);
    }
  };

  const measure = () => {
    dirty = false;
    rectMap = new Map();
    const vh = window.innerHeight;
    const vw = window.innerWidth;
    cards.forEach((card) => {
      if (!card.isConnected) {
        cards.delete(card);
        return;
      }
      const rect = card.getBoundingClientRect();
      // Only cache cards near/inside the viewport
      if (rect.width > 0 && rect.height > 0 && rect.bottom > -REACH_MARGIN && rect.top < vh + REACH_MARGIN && rect.right > -REACH_MARGIN && rect.left < vw + REACH_MARGIN) {
        rectMap.set(card, rect);
      }
    });
  };

  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;
    if (dirty) measure();
    if (!cards.size) return;

    const nearTarget = pointer.inside ? 1 : 0;
    if (!light.ready && nearTarget) {
      light.x = pointer.x;
      light.y = pointer.y;
      light.ready = true;
    }

    const follow = 1 - Math.exp(-dt / 0.05);
    light.x += (pointer.x - light.x) * follow;
    light.y += (pointer.y - light.y) * follow;
    const fade = 1 - Math.exp(-dt / (nearTarget > light.near ? 0.12 : 0.32));
    light.near += (nearTarget - light.near) * fade;

    const busy =
      Math.abs(nearTarget - light.near) >= 0.004 ||
      Math.abs(pointer.x - light.x) + Math.abs(pointer.y - light.y) > 0.6;
    if (Math.abs(nearTarget - light.near) < 0.004) light.near = nearTarget;

    const nearStr = light.near.toFixed(2);

    rectMap.forEach((rect, card) => {
      // Proximity culling: skip cards far from the cursor (reset once on exit)
      const cx = Math.max(rect.left, Math.min(light.x, rect.right));
      const cy = Math.max(rect.top, Math.min(light.y, rect.bottom));
      const dist = Math.hypot(light.x - cx, light.y - cy);
      if (light.near < 0.01 || dist > REACH_MARGIN) {
        setVar(card, "--mg-near", "0");
        setVar(card, "--mg-hot", "0");
        return;
      }

      const inside =
        pointer.inside &&
        pointer.x >= rect.left &&
        pointer.x <= rect.right &&
        pointer.y >= rect.top &&
        pointer.y <= rect.bottom;
      setVar(card, "--mg-x", `${(light.x - rect.left).toFixed(1)}px`);
      setVar(card, "--mg-y", `${(light.y - rect.top).toFixed(1)}px`);
      setVar(card, "--mg-near", nearStr);
      setVar(card, "--mg-hot", inside ? "1" : "0");
    });

    if (busy) raf = requestAnimationFrame(frame);
  };

  function wake() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(frame);
  }

  const onMove = (e) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.inside = true;
    wake();
  };

  const onOut = (e) => {
    if (e.relatedTarget) return;
    pointer.inside = false;
    wake();
  };

  const onScrollOrResize = () => {
    dirty = true;
    if (pointer.inside) wake();
  };

  scan(document.body);

  const mo = new MutationObserver((mutations) => {
    let added = false;
    for (let i = 0; i < mutations.length; i++) {
      const nodes = mutations[i].addedNodes;
      for (let j = 0; j < nodes.length; j++) {
        const node = nodes[j];
        if (node instanceof Element) {
          pendingRoots.add(node);
          added = true;
        }
      }
    }
    if (!added || scanRaf) return;
    scanRaf = requestAnimationFrame(() => {
      scanRaf = 0;
      const before = cards.size;
      pendingRoots.forEach((node) => scan(node));
      pendingRoots.clear();
      if (cards.size !== before) {
        dirty = true;
        if (pointer.inside) wake();
      }
    });
  });
  mo.observe(document.body, { childList: true, subtree: true });

  window.addEventListener("pointermove", onMove, { passive: true });
  document.addEventListener("pointerout", onOut);
  window.addEventListener("scroll", onScrollOrResize, { passive: true, capture: true });
  window.addEventListener("resize", onScrollOrResize, { passive: true });

  return () => {
    cancelAnimationFrame(raf);
    cancelAnimationFrame(scanRaf);
    mo.disconnect();
    window.removeEventListener("pointermove", onMove);
    document.removeEventListener("pointerout", onOut);
    window.removeEventListener("scroll", onScrollOrResize, { capture: true });
    window.removeEventListener("resize", onScrollOrResize);
  };
}
