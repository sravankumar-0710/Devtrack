import { useEffect, useRef, useState } from "react";

/**
 * CountUp — smooth ease-out animated counter inspired by React Bits CountUp.
 * Supports plain integers, suffixes, and custom formatters (e.g. fmtDuration).
 */
export default function CountUp({
  to = 0,
  from = 0,
  duration = 900,
  suffix = "",
  prefix = "",
  formatter,
  className = "",
}) {
  const numericTo = Number(to) || 0;
  const numericFrom = Number(from) || 0;
  const prevRef = useRef(numericFrom);
  const [val, setVal] = useState(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      return numericTo;
    }
    return numericFrom;
  });

  useEffect(() => {
    if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      setVal(numericTo);
      prevRef.current = numericTo;
      return;
    }

    const startVal = prevRef.current;
    if (startVal === numericTo) return;
    let raf = 0;
    const startTime = performance.now();

    const tick = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      // Smooth ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      const next = startVal + (numericTo - startVal) * eased;
      setVal(progress >= 1 ? numericTo : Math.round(next));
      if (progress < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        prevRef.current = numericTo;
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [numericTo, duration]);

  const display = formatter ? formatter(val) : `${prefix}${val.toLocaleString()}${suffix}`;
  return <span className={className}>{display}</span>;
}
