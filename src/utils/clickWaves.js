/**
 * High-performance multi-wave border-light engine for ALL sections.
 * - HMR-safe: automatically cleans up any previous instance/canvas on hot reload.
 * - Every click spawns an independent wave without canceling earlier waves.
 * - Uses Sutherland-Hodgman Voronoi half-plane clipping so when two waves meet,
 *   they stop cleanly at the exact line of interception while still flowing outward
 *   in every unobstructed direction.
 * - Draws strictly with pre-built Path2D ctx.stroke() (zero interior fills, zero lag).
 */
export function initClickWaves() {
  if (typeof window === "undefined") return () => {};
  // Clean up any previous HMR instance so duplicate canvases/listeners never stack
  if (typeof window.__devtrackClickWavesCleanup === "function") {
    window.__devtrackClickWavesCleanup();
  }

  const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (reduced) return () => {};

  const WAVE_DURATION = 1.6;
  const RING_WIDTH = 86;
  const MAX_WAVES = 4;
  const CARD_SELECTOR = ".magic-bento__card, .card, .planner-col";
  const radiusCache = new WeakMap();

  const canvas = document.createElement("canvas");
  canvas.dataset.devtrackClickWaves = "true";
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "fixed",
    inset: "0",
    width: "100vw",
    height: "100vh",
    pointerEvents: "none",
    zIndex: "80",
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    canvas.remove();
    return () => {};
  }

  let vw = window.innerWidth;
  let vh = window.innerHeight;
  let dpr = 1; // 1x crisp border strokes cuts GPU fill rate by 75% on HiDPI displays

  let cachedCards = [];
  let clipRect = null;
  let cacheDirty = true;
  const waves = [];
  let raf = 0;
  let last = 0;

  const resize = () => {
    vw = window.innerWidth;
    vh = window.innerHeight;
    dpr = 1;
    canvas.width = vw;
    canvas.height = vh;
    cacheDirty = true;
  };

  const buildRoundedPath = (rect, radius) => {
    const p = new Path2D();
    const x = rect.left + 0.5;
    const y = rect.top + 0.5;
    const w = Math.max(0, rect.width - 1);
    const h = Math.max(0, rect.height - 1);
    const r = Math.min(radius, w / 2, h / 2);
    if (typeof p.roundRect === "function") {
      p.roundRect(x, y, w, h, r);
    } else {
      p.moveTo(x + r, y);
      p.lineTo(x + w - r, y);
      p.quadraticCurveTo(x + w, y, x + w, y + r);
      p.lineTo(x + w, y + h - r);
      p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
      p.lineTo(x + r, y + h);
      p.quadraticCurveTo(x, y + h, x, y + h - r);
      p.lineTo(x, y + r);
      p.quadraticCurveTo(x, y, x + r, y);
      p.closePath();
    }
    return p;
  };

  const rebuildCardCache = () => {
    cacheDirty = false;
    const main = document.querySelector(".app-content");
    clipRect = main ? main.getBoundingClientRect() : null;

    const next = [];
    document.querySelectorAll(CARD_SELECTOR).forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.width < 16 || rect.height < 16) return;
      if (rect.bottom < 0 || rect.top > vh || rect.right < 0 || rect.left > vw) return;
      let radius = radiusCache.get(el);
      if (radius === undefined) {
        radius = parseFloat(window.getComputedStyle(el).borderTopLeftRadius) || 16;
        radiusCache.set(el, radius);
      }
      next.push({ rect, path: buildRoundedPath(rect, radius) });
    });
    cachedCards = next;
  };

  // Clip polygon to half-plane (p - m) · n <= 0 (keeps points strictly on wave's side of bisector)
  const clipPolygonToHalfPlane = (poly, mx, my, nx, ny) => {
    const out = [];
    const len = poly.length;
    if (len === 0) return out;
    for (let i = 0; i < len; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % len];
      const da = (a[0] - mx) * nx + (a[1] - my) * ny;
      const db = (b[0] - mx) * nx + (b[1] - my) * ny;
      const inA = da <= 0;
      const inB = db <= 0;
      if (inA && inB) {
        out.push(b);
      } else if (inA && !inB) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
      } else if (!inA && inB) {
        const t = da / (da - db);
        out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
        out.push(b);
      }
    }
    return out;
  };

  // Compute exact Voronoi cell polygon for wave[idx] so colliding waves stop cleanly at the seam
  const getWaveCellPolygon = (idx) => {
    const w = waves[idx];
    const left = clipRect ? clipRect.left : 0;
    const top = clipRect ? clipRect.top : 0;
    const right = clipRect ? clipRect.right : vw;
    const bottom = clipRect ? clipRect.bottom : vh;

    let poly = [
      [left, top],
      [right, top],
      [right, bottom],
      [left, bottom],
    ];

    for (let j = 0; j < waves.length; j++) {
      if (j === idx) continue;
      const other = waves[j];
      const dx = other.x - w.x;
      const dy = other.y - w.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 18) continue;
      // Only clip along the seam once the two waves actually reach/approach each other
      if (w.r + other.r < dist) continue;
      // Exact meeting seam adjusted for each wave's current radius
      const frac = w.r / (w.r + other.r);
      const mx = w.x + dx * frac;
      const my = w.y + dy * frac;
      poly = clipPolygonToHalfPlane(poly, mx, my, dx, dy);
      if (poly.length < 3) return null;
    }

    return poly;
  };

  const ringTouchesRect = (w, rect) => {
    const cx = Math.max(rect.left, Math.min(w.x, rect.right));
    const cy = Math.max(rect.top, Math.min(w.y, rect.bottom));
    const minDist = Math.hypot(w.x - cx, w.y - cy);
    if (minDist > w.r) return false;

    const fx = Math.abs(w.x - rect.left) > Math.abs(w.x - rect.right) ? rect.left : rect.right;
    const fy = Math.abs(w.y - rect.top) > Math.abs(w.y - rect.bottom) ? rect.top : rect.bottom;
    const maxDist = Math.hypot(w.x - fx, w.y - fy);
    return maxDist >= Math.max(0, w.r - RING_WIDTH);
  };

  const frame = (now) => {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000 || 0);
    last = now;

    if (cacheDirty) rebuildCardCache();

    // Advance all active waves independently
    for (let i = waves.length - 1; i >= 0; i--) {
      const w = waves[i];
      w.t += dt;
      const p = Math.min(1, w.t / w.duration);
      const eased = 0.55 * p + 0.45 * Math.pow(p, 1.5);
      w.r = 28 + w.reach * eased;
      w.alpha = Math.pow(1 - p, 1.05);
      if (p >= 1) waves.splice(i, 1);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, vw, vh);

    if (waves.length === 0) return;

    const isLight = document.documentElement.dataset.theme === "light";
    ctx.lineWidth = isLight ? 3.2 : 1.6;
    for (let wi = 0; wi < waves.length; wi++) {
      const w = waves[wi];
      if (w.alpha < 0.01) continue;
      const cell = getWaveCellPolygon(wi);
      if (!cell || cell.length < 3) continue;

      const inner = Math.max(0, w.r - (isLight ? RING_WIDTH * 1.15 : RING_WIDTH));
      const a = isLight ? Math.min(1, Math.pow(w.alpha, 0.72)) : w.alpha;
      const grad = ctx.createRadialGradient(w.x, w.y, inner, w.x, w.y, w.r);
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(0.28, `rgba(255,255,255,${((isLight ? 0.36 : 0.14) * a).toFixed(3)})`);
      grad.addColorStop(0.62, `rgba(255,255,255,${((isLight ? 0.85 : 0.56) * a).toFixed(3)})`);
      grad.addColorStop(0.88, `rgba(255,255,255,${((isLight ? 1 : 0.95) * a).toFixed(3)})`);
      grad.addColorStop(1, "rgba(255,255,255,0)");

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(cell[0][0], cell[0][1]);
      for (let k = 1; k < cell.length; k++) ctx.lineTo(cell[k][0], cell[k][1]);
      ctx.closePath();
      ctx.clip();

      ctx.strokeStyle = grad;
      for (let ci = 0; ci < cachedCards.length; ci++) {
        const card = cachedCards[ci];
        if (!ringTouchesRect(w, card.rect)) continue;
        ctx.stroke(card.path);
      }
      ctx.restore();
    }

    raf = requestAnimationFrame(frame);
  };

  const spawnWave = (x, y) => {
    const reach =
      Math.max(
        Math.hypot(x, y),
        Math.hypot(vw - x, y),
        Math.hypot(x, vh - y),
        Math.hypot(vw - x, vh - y)
      ) + 120;

    if (waves.length >= MAX_WAVES) waves.shift();

    waves.push({
      x,
      y,
      t: 0,
      r: 28,
      reach,
      duration: WAVE_DURATION,
      alpha: 1,
    });

    cacheDirty = true;
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  const onPointerDown = (e) => {
    const target = e.target;
    if (!(target instanceof Element)) return;
    if (
      target.closest(".app-sidebar") ||
      target.closest(".app-topbar") ||
      target.closest(".dt-dock") ||
      target.closest("input, textarea, select")
    ) {
      return;
    }
    spawnWave(e.clientX, e.clientY);
  };

  const markDirty = () => {
    cacheDirty = true;
  };

  resize();
  window.addEventListener("pointerdown", onPointerDown, true);
  window.addEventListener("resize", resize, { passive: true });
  window.addEventListener("scroll", markDirty, { passive: true, capture: true });
  window.addEventListener("hashchange", markDirty);

  const cleanup = () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("pointerdown", onPointerDown, true);
    window.removeEventListener("resize", resize);
    window.removeEventListener("scroll", markDirty, { capture: true });
    window.removeEventListener("hashchange", markDirty);
    canvas.remove();
    if (window.__devtrackClickWavesCleanup === cleanup) {
      delete window.__devtrackClickWavesCleanup;
    }
  };

  window.__devtrackClickWavesCleanup = cleanup;
  return cleanup;
}
