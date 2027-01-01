import { useMemo, useState, useRef, useEffect, useCallback, memo } from "react";
import {
  CalendarRange, ChevronDown, ChevronRight, ChevronLeft,
  Undo2, ExternalLink, Calendar,
} from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  BookOpen01Icon, SourceCodeIcon, Brain02Icon, Wrench01Icon,
  Search01Icon, Cancel01Icon, CheckmarkCircle02Icon, CircleIcon,
} from "@hugeicons/core-free-icons";
import { Card } from "../components/Card";
import { PLAN_365, getPlanStartDate, dateForDay, todayDayNum, joinField } from "../data/curriculum365";
import { classifyDsaTopic } from "../data/dsaTopicGuide";

const DIFFICULTY_COLORS = { Easy: "#f4f4f4", Medium: "#e4e4e4", Hard: "#d4d4d4", Mixed: "#a2a2a2" };
const TRACK_FIELD = { t1: "learn", t2: "practice", t3: "dsaTopic", t4: "project" };
const groupLabel = (d) => `Volume ${d.volume} — ${d.volumeTitle}`;
const cleanText = (s) => (typeof s === "string" ? s.replace(/`/g, "") : s);

const TRACK_DEFS = [
  { key: "t1", icon: BookOpen01Icon, label: "Learn",    color: "#d4d4d4" },
  { key: "t2", icon: SourceCodeIcon, label: "Practice", color: "#f4f4f4" },
  { key: "t3", icon: Brain02Icon,    label: "DSA",      color: "#e4e4e4" },
  { key: "t4", icon: Wrench01Icon,   label: "Project",  color: "#a2a2a2" },
];

// Must match .planner-col width (238px) + .planner-hscroll gap (16px)
const COL_WIDTH = 238;
const COL_GAP = 16;
const COL_STRIDE = COL_WIDTH + COL_GAP;
const WINDOW_OVERSCAN = 3; // lean overscan cuts mounted columns by >60% while scrolling smoothly

const DAY_META_CACHE = new Map();
function getDayMeta(dayNum, startDate) {
  const key = `${startDate}:${dayNum}`;
  let cached = DAY_META_CACHE.get(key);
  if (cached) return cached;
  const date = dateForDay(dayNum, startDate);
  cached = {
    date,
    dateInput: toDateInputValue(date),
    weekday: date.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase(),
    dateNum: date.getDate(),
    monthShort: date.toLocaleDateString(undefined, { month: "short" }).toUpperCase(),
  };
  DAY_META_CACHE.set(key, cached);
  return cached;
}

const PlannerDayColumn = memo(function PlannerDayColumn({
  d,
  startDate,
  isToday,
  isSelected,
  done,
  t1Done,
  t2Done,
  t3Done,
  t4Done,
  onSelectDay,
  onToggleDay,
  onToggleTrack,
}) {
  const meta = getDayMeta(d.day, startDate);
  const doneFlags = { t1: t1Done, t2: t2Done, t3: t3Done, t4: t4Done };
  const tasksDone = (t1Done ? 1 : 0) + (t2Done ? 1 : 0) + (t3Done ? 1 : 0) + (t4Done ? 1 : 0);

  return (
    <div
      className={`planner-col ${isToday ? "planner-col-today" : ""} ${isSelected ? "planner-col-selected" : ""}`}
    >
      <div
        onClick={() => onSelectDay(d.day, meta.dateInput)}
        className="planner-day-head"
      >
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", color: isToday ? "#f4f4f4" : "#727272" }}>
            {meta.weekday} · {meta.monthShort}
          </div>
          <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 2 }}>
            <span className="mono-num" style={{ fontSize: 22, fontWeight: 700, color: isToday ? "#f4f4f4" : "#fff", lineHeight: 1 }}>
              {meta.dateNum}
            </span>
            <span className="mono-num" style={{ fontSize: 10, fontWeight: 700, color: "#727272" }}>D{d.day}</span>
          </div>
        </div>

        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleDay(d.day, done);
          }}
          className="btn-icon-ghost"
          title={done ? "Undo — mark day incomplete" : "Mark day complete"}
        >
          {done ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={19} color="#f4f4f4" strokeWidth={2} /> : <HugeiconsIcon icon={CircleIcon} size={19} color="#535353" strokeWidth={1.8} />}
        </button>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6 }}>
        {isToday && (
          <span style={{ fontSize: 8, fontWeight: 700, color: "var(--red-rose)", background: "var(--red-deep)", border: "1px solid var(--red-crimson)", padding: "2px 5px", borderRadius: 4 }}>
            TODAY
          </span>
        )}
        {d.dayType === "sunday" && (
          <span style={{ fontSize: 8, fontWeight: 700, color: "#a2a2a2", background: "rgba(244, 244, 244,0.12)", padding: "2px 5px", borderRadius: 4 }}>
            DEEP WORK
          </span>
        )}
        <span style={{ fontSize: 9, fontWeight: 700, color: tasksDone === 4 ? "#f4f4f4" : "#727272", marginLeft: "auto" }}>
          {tasksDone}/4
        </span>
      </div>

      <div
        onClick={() => onSelectDay(d.day, meta.dateInput)}
        title={d.focus}
        style={{
          fontSize: 12.5, fontWeight: 600,
          color: done ? "#727272" : "#f4f4f4",
          textDecoration: done ? "line-through" : "none",
          lineHeight: 1.45, marginBottom: 12, cursor: "pointer",
          display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
          minHeight: 36,
        }}
      >
        {cleanText(d.focus)}
      </div>

      <div className="planner-col-tasks">
        {TRACK_DEFS.map((t) => {
          const tDone = !!doneFlags[t.key];
          const text = cleanText(joinField(d[TRACK_FIELD[t.key]]));
          if (!text) return null;
          return (
            <div
              key={t.key}
              onClick={() => onToggleTrack?.(d.day, t.key)}
              title={text}
              className="planner-card-task"
              style={{
                borderColor: tDone ? "rgba(244, 244, 244,0.28)" : "transparent",
                background: tDone ? "rgba(244, 244, 244,0.08)" : "rgba(255,255,255,0.03)",
              }}
            >
              <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                <div style={{ marginTop: 2, flexShrink: 0 }}>
                  {tDone ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} color="#f4f4f4" strokeWidth={2} /> : <HugeiconsIcon icon={CircleIcon} size={15} color="#535353" strokeWidth={1.8} />}
                </div>
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{
                    fontSize: 12.5, color: tDone ? "#727272" : "#f4f4f4",
                    textDecoration: tDone ? "line-through" : "none",
                    lineHeight: 1.5, marginBottom: 7,
                    display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                  }}>
                    {text}
                  </div>
                  <span style={{
                    display: "inline-flex", alignItems: "center", gap: 4,
                    fontSize: 9.5, fontWeight: 700, color: t.color, letterSpacing: "0.04em",
                  }}>
                    <HugeiconsIcon icon={t.icon} size={11} color={t.color} strokeWidth={1.8} /> {t.label.toUpperCase()}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
});

function toDateInputValue(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dayNumFromDateStr(dateStr, startIso) {
  if (!dateStr) return null;
  const start = new Date(startIso + "T00:00:00");
  const target = new Date(dateStr + "T00:00:00");
  if (Number.isNaN(target.getTime())) return null;
  const diff = Math.floor((target - start) / 86400000) + 1;
  return Math.max(1, Math.min(365, diff));
}

/**
 * AllDaysView — windowed Focus Flow-style Study Planner.
 * Only mounts a sliding window of ~25-30 day columns around the scroll
 * position, cutting DOM size by >90% while keeping smooth scrolling accurate.
 */
export function AllDaysView({
  engineState = {}, planStartDate, isDayComplete, markDayComplete, markDayIncomplete,
  toggleTrackComplete, isTrackComplete,
}) {
  const effectiveStartDate = planStartDate || getPlanStartDate();
  const planEndDateStr = useMemo(() => toDateInputValue(dateForDay(365, effectiveStartDate)), [effectiveStartDate]);
  const todayNum = todayDayNum(effectiveStartDate);
  const clampedToday = Math.max(1, Math.min(365, todayNum));
  const completedDays = engineState.completedDays || {};
  const totalDone = Object.keys(completedDays).length;

  const scrollerRef = useRef(null);
  const targetScrollRef = useRef(0);
  const animRafRef = useRef(null);
  const scrollInfoRafRef = useRef(null);
  const hasAutoScrolled = useRef(false);
  const pendingJumpRef = useRef(null);

  const [viewMode, setViewMode] = useState("week"); // week | volume
  const [selectedDayNum, setSelectedDayNum] = useState(clampedToday);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [windowBounds, setWindowBounds] = useState(() => {
    const start = Math.max(0, clampedToday - 1 - WINDOW_OVERSCAN);
    const end = Math.min(365, clampedToday - 1 + 6 + WINDOW_OVERSCAN);
    return { start, end };
  });
  const [visibleRange, setVisibleRange] = useState({ start: clampedToday, end: Math.min(365, clampedToday + 4) });
  const [dateInput, setDateInput] = useState(() => toDateInputValue(dateForDay(clampedToday)));
  const [dayNumInput, setDayNumInput] = useState(String(clampedToday));
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all"); // all | done | missed | upcoming
  const [openStages, setOpenStages] = useState(() => {
    const day = PLAN_365[Math.min(Math.max(todayNum - 1, 0), PLAN_365.length - 1)];
    return new Set(day ? [groupLabel(day)] : []);
  });

  const q = query.trim().toLowerCase();

  const stages = useMemo(() => {
    const byStage = new Map();
    PLAN_365.forEach((d) => {
      const label = groupLabel(d);
      if (!byStage.has(label)) byStage.set(label, []);
      byStage.get(label).push(d);
    });
    return [...byStage.entries()];
  }, []);

  const matchesQuery = useCallback((d) => {
    if (!q) return true;
    return (
      String(d.day).includes(q) ||
      groupLabel(d).toLowerCase().includes(q) ||
      d.weekTitle.toLowerCase().includes(q) ||
      d.focus.toLowerCase().includes(q) ||
      joinField(d.learn).toLowerCase().includes(q) ||
      joinField(d.practice).toLowerCase().includes(q) ||
      joinField(d.dsaTopic).toLowerCase().includes(q) ||
      joinField(d.project).toLowerCase().includes(q)
    );
  }, [q]);

  const matchesFilter = useCallback((d) => {
    const done = isDayComplete ? isDayComplete(d.day) : !!completedDays[d.day];
    if (filter === "done") return done;
    if (filter === "missed") return !done && d.day < todayNum;
    if (filter === "upcoming") return d.day >= todayNum;
    return true;
  }, [isDayComplete, completedDays, filter, todayNum]);

  const filteredDays = useMemo(
    () => PLAN_365.filter((d) => matchesQuery(d) && matchesFilter(d)),
    [matchesQuery, matchesFilter]
  );

  const handleSelectDay = useCallback((dayNum, dateStr) => {
    setSelectedDayNum(dayNum);
    setDateInput(dateStr);
    setDayNumInput(String(dayNum));
    setDrawerOpen(true);
  }, []);

  const handleToggleDay = useCallback((dayNum, isDone) => {
    if (isDone) markDayIncomplete?.(dayNum);
    else markDayComplete?.(dayNum);
  }, [markDayComplete, markDayIncomplete]);

  const stopLerp = useCallback(() => {
    if (animRafRef.current) {
      cancelAnimationFrame(animRafRef.current);
      animRafRef.current = null;
    }
  }, []);

  const syncWindowFromScroll = useCallback(() => {
    const el = scrollerRef.current;
    if (!el || filteredDays.length === 0) return;

    const left = el.scrollLeft;
    const vw = el.clientWidth || 1000;
    const firstVisIdx = Math.max(0, Math.min(filteredDays.length - 1, Math.floor(left / COL_STRIDE)));
    const visCount = Math.max(1, Math.ceil(vw / COL_STRIDE));
    const lastVisIdx = Math.max(firstVisIdx, Math.min(filteredDays.length - 1, firstVisIdx + visCount - 1));

    const winStart = Math.max(0, firstVisIdx - WINDOW_OVERSCAN);
    const winEnd = Math.min(filteredDays.length, lastVisIdx + 1 + WINDOW_OVERSCAN);

    setWindowBounds((prev) => (prev.start === winStart && prev.end === winEnd ? prev : { start: winStart, end: winEnd }));
    const rStart = filteredDays[firstVisIdx].day;
    const rEnd = filteredDays[lastVisIdx].day;
    setVisibleRange((prev) => (prev.start === rStart && prev.end === rEnd ? prev : { start: rStart, end: rEnd }));
  }, [filteredDays]);

  const startLerp = useCallback((targetLeft) => {
    const el = scrollerRef.current;
    if (!el) return;
    const totalWidth = Math.max(0, filteredDays.length * COL_STRIDE - COL_GAP);
    const maxScroll = Math.max(0, totalWidth - el.clientWidth);
    targetScrollRef.current = Math.max(0, Math.min(maxScroll, targetLeft));

    if (animRafRef.current) return;
    const step = () => {
      const current = el.scrollLeft;
      const target = targetScrollRef.current;
      const diff = target - current;

      if (Math.abs(diff) < 0.6) {
        el.scrollLeft = target;
        animRafRef.current = null;
        syncWindowFromScroll();
        return;
      }

      el.scrollLeft = current + diff * 0.16;
      syncWindowFromScroll();
      animRafRef.current = requestAnimationFrame(step);
    };
    animRafRef.current = requestAnimationFrame(step);
  }, [filteredDays.length, syncWindowFromScroll]);

  // Scroll so the target day sits as the FIRST (leftmost) visible column
  const scrollToDay = useCallback((dayNum, smooth = true) => {
    const el = scrollerRef.current;
    if (!el) return;
    const idx = filteredDays.findIndex((d) => d.day === dayNum);
    if (idx < 0) return;

    const totalWidth = Math.max(0, filteredDays.length * COL_STRIDE - COL_GAP);
    const maxScroll = Math.max(0, totalWidth - el.clientWidth);
    const desired = Math.max(0, Math.min(maxScroll, idx * COL_STRIDE));

    // Pre-expand window around destination before setting scrollLeft so target mounts cleanly
    const winStart = Math.max(0, idx - WINDOW_OVERSCAN);
    const winEnd = Math.min(filteredDays.length, idx + 8 + WINDOW_OVERSCAN);
    setWindowBounds({ start: winStart, end: winEnd });

    if (!smooth) {
      stopLerp();
      el.scrollLeft = desired;
      targetScrollRef.current = desired;
      syncWindowFromScroll();
    } else {
      startLerp(desired);
    }
  }, [filteredDays, stopLerp, startLerp, syncWindowFromScroll]);

  // Cancel initial auto-scroll if user starts interacting manually
  const cancelAutoMount = useCallback(() => {
    hasAutoScrolled.current = true;
  }, []);

  // Land reliably with Today as the FIRST column on initial open (StrictMode-safe)
  useEffect(() => {
    if (viewMode !== "week" || hasAutoScrolled.current) return;
    let active = true;
    const run = (markDone) => {
      if (!active || hasAutoScrolled.current) return;
      const el = scrollerRef.current;
      if (!el) return;
      scrollToDay(clampedToday, false);
      if (markDone && el.clientWidth > 0) hasAutoScrolled.current = true;
    };
    const r1 = requestAnimationFrame(() => run(false));
    const t1 = setTimeout(() => run(false), 90);
    const t2 = setTimeout(() => run(true), 260);
    const el = scrollerRef.current;
    el?.addEventListener("pointerdown", cancelAutoMount, { passive: true });
    el?.addEventListener("wheel", cancelAutoMount, { passive: true });
    el?.addEventListener("touchstart", cancelAutoMount, { passive: true });
    return () => {
      active = false;
      cancelAnimationFrame(r1);
      clearTimeout(t1);
      clearTimeout(t2);
      el?.removeEventListener("pointerdown", cancelAutoMount);
      el?.removeEventListener("wheel", cancelAutoMount);
      el?.removeEventListener("touchstart", cancelAutoMount);
    };
  }, [viewMode, clampedToday, scrollToDay, cancelAutoMount]);

  // Execute pending day/date jump using the latest filteredDays after filter resets
  useEffect(() => {
    const req = pendingJumpRef.current;
    if (!req || viewMode !== "week") return;
    if (filter !== "all" || query !== "") return;
    pendingJumpRef.current = null;
    const r1 = requestAnimationFrame(() => scrollToDay(req.dayNum, req.smooth));
    return () => cancelAnimationFrame(r1);
  }, [filteredDays, filter, query, viewMode, scrollToDay]);

  // Re-clamp window if search/filter changes the list length
  useEffect(() => {
    if (viewMode === "week") syncWindowFromScroll();
  }, [filteredDays.length, viewMode, syncWindowFromScroll]);

  useEffect(() => () => {
    stopLerp();
    if (scrollInfoRafRef.current) cancelAnimationFrame(scrollInfoRafRef.current);
  }, [stopLerp]);

  // Native non-passive wheel + drag listeners:
  // - Plain vertical wheel glides smoothly via rAF lerp
  // - Shift+wheel, trackpad deltaX, and scrollbar drag cancel lerp immediately
  useEffect(() => {
    const el = scrollerRef.current;
    if (!el || viewMode !== "week") return;

    const cancelAutoScroll = () => {
      stopLerp();
      targetScrollRef.current = el.scrollLeft;
    };

    const onWheel = (e) => {
      if (e.shiftKey || Math.abs(e.deltaX) >= Math.abs(e.deltaY)) {
        cancelAutoScroll();
        return;
      }
      e.preventDefault();
      const scale = e.deltaMode === 1 ? 32 : 1;
      const delta = e.deltaY * scale * 1.15;
      const base = animRafRef.current ? targetScrollRef.current : el.scrollLeft;
      startLerp(base + delta);
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", cancelAutoScroll, { passive: true });
    el.addEventListener("touchstart", cancelAutoScroll, { passive: true });
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", cancelAutoScroll);
      el.removeEventListener("touchstart", cancelAutoScroll);
    };
  }, [viewMode, filteredDays.length, startLerp, stopLerp]);

  const handleScroll = useCallback(() => {
    if (!animRafRef.current && scrollerRef.current) {
      targetScrollRef.current = scrollerRef.current.scrollLeft;
    }
    if (scrollInfoRafRef.current) return;
    scrollInfoRafRef.current = requestAnimationFrame(() => {
      scrollInfoRafRef.current = null;
      syncWindowFromScroll();
    });
  }, [syncWindowFromScroll]);

  const shiftDays = useCallback((deltaDays) => {
    const el = scrollerRef.current;
    if (!el) return;
    const base = animRafRef.current ? targetScrollRef.current : el.scrollLeft;
    startLerp(base + deltaDays * COL_STRIDE);
  }, [startLerp]);

  // Keyboard navigation: ArrowLeft/ArrowRight scroll days or step drawer; Esc closes drawer
  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "Escape" && drawerOpen) {
        setDrawerOpen(false);
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        const delta = e.key === "ArrowRight" ? 1 : -1;
        if (drawerOpen) {
          e.preventDefault();
          setSelectedDayNum((prev) => Math.max(1, Math.min(365, prev + delta)));
        } else if (viewMode === "week") {
          e.preventDefault();
          shiftDays(delta * 2);
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen, viewMode, shiftDays]);

  const jumpToDayNumber = (raw) => {
    const parsed = parseInt(raw, 10);
    if (Number.isNaN(parsed)) return;
    const dayNum = Math.max(1, Math.min(365, parsed));
    setDayNumInput(String(dayNum));
    setDateInput(toDateInputValue(dateForDay(dayNum)));
    setFilter("all");
    setQuery("");
    setSelectedDayNum(dayNum);
    if (viewMode === "week") {
      if (filter === "all" && query === "") {
        requestAnimationFrame(() => scrollToDay(dayNum, true));
      } else {
        pendingJumpRef.current = { dayNum, smooth: true };
      }
    } else {
      const target = PLAN_365[dayNum - 1];
      if (target) setOpenStages((prev) => new Set(prev).add(groupLabel(target)));
      requestAnimationFrame(() => {
        document.getElementById(`day-${dayNum}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
  };

  const jumpToDate = (dateStr) => {
    setDateInput(dateStr);
    const dayNum = dayNumFromDateStr(dateStr, effectiveStartDate);
    if (!dayNum) return;
    setDayNumInput(String(dayNum));
    jumpToDayNumber(dayNum);
  };

  const jumpToToday = () => jumpToDayNumber(clampedToday);

  const toggleStage = (stage) => {
    setOpenStages((prev) => {
      const next = new Set(prev);
      next.has(stage) ? next.delete(stage) : next.add(stage);
      return next;
    });
  };

  const rangeLabel = useMemo(() => {
    const first = dateForDay(visibleRange.start).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    const last = dateForDay(visibleRange.end).toLocaleDateString(undefined, { month: "short", day: "numeric" });
    return `${first} – ${last}`;
  }, [visibleRange]);

  const selectedPlan = PLAN_365.find((d) => d.day === selectedDayNum) || PLAN_365[clampedToday - 1];

  // Windowed slice + virtual left/right spacer widths
  const safeStart = Math.max(0, Math.min(windowBounds.start, filteredDays.length));
  const safeEnd = Math.max(safeStart, Math.min(windowBounds.end, filteredDays.length));
  const windowedDays = filteredDays.slice(safeStart, safeEnd);
  const leftSpacer = safeStart * COL_STRIDE;
  const rightSpacer = Math.max(0, (filteredDays.length - safeEnd) * COL_STRIDE);

  return (
    <div className="planner-shell-page">
      <Card style={{ padding: "26px 28px" }}>
        {/* Header row */}
        <div className="planner-header" style={{ marginBottom: 20 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
              <CalendarRange size={16} color="#f4f4f4" />
              <h1 className="page-title">Study Planner</h1>
            </div>
            <div style={{ fontSize: 12, color: "#727272" }}>
              {totalDone} of 365 days complete · scroll smoothly to move through dates or pick any date
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <div className="planner-segment">
              <button
                onClick={() => setViewMode("week")}
                className={`planner-segment-btn ${viewMode === "week" ? "planner-segment-btn-active" : ""}`}
              >
                By Date
              </button>
              <button
                onClick={() => setViewMode("volume")}
                className={`planner-segment-btn ${viewMode === "volume" ? "planner-segment-btn-active" : ""}`}
              >
                By Volume
              </button>
            </div>

            <label className="planner-date-picker" title="Jump to a specific date">
              <Calendar size={12} color="#a2a2a2" style={{ flexShrink: 0 }} />
              <input
                type="date"
                value={dateInput}
                min={effectiveStartDate}
                max={planEndDateStr}
                onChange={(e) => jumpToDate(e.target.value)}
              />
            </label>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                jumpToDayNumber(dayNumInput);
              }}
              className="planner-date-picker"
              style={{ gap: 5, cursor: "text" }}
              title="Jump by Day number (1–365)"
            >
              <span style={{ fontSize: 10, fontWeight: 700, color: "#727272" }}>DAY</span>
              <input
                type="number"
                min={1}
                max={365}
                value={dayNumInput}
                onChange={(e) => setDayNumInput(e.target.value)}
                placeholder="1–365"
                style={{
                  width: 50, background: "transparent", border: "none", outline: "none",
                  padding: 0, fontSize: 11, fontWeight: 700, color: "#f4f4f4", fontFamily: "inherit",
                }}
              />
              <button
                type="submit"
                style={{
                  border: "none", background: "rgba(244, 244, 244,0.14)", color: "#f4f4f4",
                  borderRadius: 5, padding: "2px 7px", fontSize: 10, fontWeight: 700,
                  cursor: "pointer", fontFamily: "inherit",
                }}
              >
                Go
              </button>
            </form>

            {viewMode === "week" && (
              <div className="planner-week-nav">
                <button onClick={() => shiftDays(-4)} className="planner-icon-btn" title="Scroll back">
                  <ChevronLeft size={14} />
                </button>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#f4f4f4", minWidth: 112, textAlign: "center", whiteSpace: "nowrap" }}>
                  {rangeLabel}
                </span>
                <button onClick={() => shiftDays(4)} className="planner-icon-btn" title="Scroll forward">
                  <ChevronRight size={14} />
                </button>
              </div>
            )}

            <button onClick={jumpToToday} className="btn-accent-soft">Today</button>
          </div>
        </div>

        {/* Search + Filter Row */}
        <div className="toolbar-row" style={{ marginBottom: 18 }}>
          <div className="search-box" style={{ flex: "1 1 200px" }}>
            <HugeiconsIcon icon={Search01Icon} size={14} color="#727272" strokeWidth={1.8} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tasks, days, or topics..."
            />
            {query && (
              <button className="btn-icon-ghost" onClick={() => setQuery("")}>
                <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} />
              </button>
            )}
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              { id: "all", label: "All" },
              { id: "done", label: "Done" },
              { id: "missed", label: "Catch up" },
              { id: "upcoming", label: "Upcoming" },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilter(f.id)}
                className={`ui-pill ${filter === f.id ? "ui-pill-active" : ""}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* ── BY DATE: WINDOWED HORIZONTAL SCROLLER ─────────────────────────── */}
        {viewMode === "week" && (
          filteredDays.length === 0 ? (
            <div style={{ textAlign: "center", padding: "48px 16px", color: "#727272", fontSize: 13 }}>
              No days match this search or filter.
            </div>
          ) : (
            <div ref={scrollerRef} onScroll={handleScroll} className="planner-hscroll">
              {leftSpacer > 0 && <div style={{ flex: `0 0 ${leftSpacer - COL_GAP}px` }} aria-hidden="true" />}

              {windowedDays.map((d) => {
                const done = isDayComplete ? isDayComplete(d.day) : !!completedDays[d.day];
                return (
                  <PlannerDayColumn
                    key={d.day}
                    d={d}
                    startDate={effectiveStartDate}
                    isToday={d.day === todayNum}
                    isSelected={selectedDayNum === d.day}
                    done={done}
                    t1Done={!!isTrackComplete?.(d.day, "t1")}
                    t2Done={!!isTrackComplete?.(d.day, "t2")}
                    t3Done={!!isTrackComplete?.(d.day, "t3")}
                    t4Done={!!isTrackComplete?.(d.day, "t4")}
                    onSelectDay={handleSelectDay}
                    onToggleDay={handleToggleDay}
                    onToggleTrack={toggleTrackComplete}
                  />
                );
              })}

              {rightSpacer > 0 && <div style={{ flex: `0 0 ${rightSpacer - COL_GAP}px` }} aria-hidden="true" />}
            </div>
          )
        )}

        {/* ── BY VOLUME: COLLAPSIBLE FULL LIST ──────────────────────────────── */}
        {viewMode === "volume" && (
          <div style={{ maxHeight: 560, overflowY: "auto", paddingRight: 4 }}>
            {stages.map(([stage, days]) => {
              const visibleDays = days.filter((d) => matchesQuery(d) && matchesFilter(d));
              if (visibleDays.length === 0) return null;

              const stageDone = days.filter((d) => (isDayComplete ? isDayComplete(d.day) : !!completedDays[d.day])).length;
              const open = openStages.has(stage);

              return (
                <div
                  key={stage}
                  style={{
                    marginBottom: 10, borderRadius: 10, overflow: "hidden",
                    border: "1px solid rgba(255,255,255,0.07)", background: "rgba(255,255,255,0.02)",
                  }}
                >
                  <button
                    onClick={() => toggleStage(stage)}
                    style={{
                      width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between",
                      gap: 12, padding: "14px 16px", background: "none", border: "none", cursor: "pointer",
                      fontFamily: "inherit", textAlign: "left",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                      {open ? <ChevronDown size={15} color="#727272" /> : <ChevronRight size={15} color="#727272" />}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {stage}
                        </div>
                        <div style={{ fontSize: 11, color: "#727272", marginTop: 1 }}>
                          Days {days[0].day}–{days[days.length - 1].day} · {stageDone}/{days.length} complete
                        </div>
                      </div>
                    </div>
                    <div style={{ width: 90, flexShrink: 0 }}>
                      <ProgressBar pct={days.length ? Math.round((stageDone / days.length) * 100) : 0} color="#f4f4f4" />
                    </div>
                  </button>

                  {open && (
                    <div className="planner-detail-expand" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                      {visibleDays.map((d) => (
                        <DayRow
                          key={d.day}
                          plan={d}
                          isToday={d.day === todayNum}
                          done={isDayComplete ? isDayComplete(d.day) : !!completedDays[d.day]}
                          onMarkDone={() => markDayComplete?.(d.day)}
                          onUndo={() => markDayIncomplete?.(d.day)}
                          isTrackComplete={isTrackComplete}
                          onToggleTrack={(trackKey) => toggleTrackComplete?.(d.day, trackKey)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {drawerOpen && selectedPlan && (
        <>
          <div className="day-drawer-backdrop" onClick={() => setDrawerOpen(false)} />
          <aside className="day-drawer-panel" role="dialog" aria-modal="true" aria-label={`Day ${selectedPlan.day} details`}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 16, paddingBottom: 14, borderBottom: "1px solid #242424" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <button
                  className="planner-icon-btn"
                  disabled={selectedPlan.day <= 1}
                  onClick={() => setSelectedDayNum((n) => Math.max(1, n - 1))}
                  title="Previous day (←)"
                >
                  <ChevronLeft size={15} />
                </button>
                <span className="mono-num" style={{ fontSize: 12, fontWeight: 700, color: "#e5e5e5", minWidth: 68, textAlign: "center" }}>
                  Day {selectedPlan.day}
                </span>
                <button
                  className="planner-icon-btn"
                  disabled={selectedPlan.day >= 365}
                  onClick={() => setSelectedDayNum((n) => Math.min(365, n + 1))}
                  title="Next day (→)"
                >
                  <ChevronRight size={15} />
                </button>
              </div>
              <button
                className="planner-icon-btn"
                onClick={() => setDrawerOpen(false)}
                title="Close (Esc)"
                aria-label="Close day detail drawer"
              >
                <HugeiconsIcon icon={Cancel01Icon} size={15} strokeWidth={2} />
              </button>
            </div>
            <DayDetailPanel
              plan={selectedPlan}
              done={isDayComplete ? isDayComplete(selectedPlan.day) : !!completedDays[selectedPlan.day]}
              onMarkDone={() => markDayComplete?.(selectedPlan.day)}
              onUndo={() => markDayIncomplete?.(selectedPlan.day)}
              isTrackComplete={isTrackComplete}
              onToggleTrack={(trackKey) => toggleTrackComplete?.(selectedPlan.day, trackKey)}
              inDrawer
            />
          </aside>
        </>
      )}
    </div>
  );
}

// ─── SUB-COMPONENTS ─────────────────────────────────────────────────────────

function DayDetailPanel({ plan, done, onMarkDone, onUndo, isTrackComplete, onToggleTrack, inDrawer = false }) {
  const date = dateForDay(plan.day);
  const dateLabel = date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", year: "numeric" });
  const dsaResolved = (plan.dsaTopic || []).map(classifyDsaTopic).filter(Boolean);
  const Wrapper = inDrawer ? "div" : Card;
  const wrapperProps = inDrawer ? {} : { style: { marginTop: 18, padding: "20px 24px" } };

  return (
    <Wrapper {...wrapperProps}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", color: "#727272", marginBottom: 4 }}>
            DAY {plan.day} · {dateLabel.toUpperCase()} · {groupLabel(plan)}
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>{cleanText(plan.focus)}</div>
          <div style={{ fontSize: 11, color: "#727272", marginTop: 2 }}>
            Week {plan.week} — {cleanText(plan.weekTitle)}
            {plan.dsaTarget != null ? ` · DSA ${plan.dsaRunningTotal}/${plan.dsaYearTotal}` : ""}
          </div>
        </div>

        <button onClick={done ? onUndo : onMarkDone} className={done ? "btn-surface" : "btn-accent-soft"} style={done ? { color: "#a2a2a2", borderColor: "rgba(244, 244, 244,0.4)" } : undefined}>
          {done ? <><Undo2 size={12} /> Undo day</> : <><HugeiconsIcon icon={CheckmarkCircle02Icon} size={14} strokeWidth={2} /> Mark day complete</>}
        </button>
      </div>

      <div className={inDrawer ? "" : "track-grid-4"} style={inDrawer ? { display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 } : { marginBottom: 12 }}>
        {TRACK_DEFS.map((t) => (
          <TrackLine
            key={t.key}
            icon={<HugeiconsIcon icon={t.icon} size={13} color={t.color} strokeWidth={1.8} />}
            label={t.label}
            text={cleanText(joinField(plan[TRACK_FIELD[t.key]]))}
            done={isTrackComplete ? isTrackComplete(plan.day, t.key) : false}
            onToggle={() => onToggleTrack?.(t.key)}
          />
        ))}
      </div>

      {(joinField(plan.certification) || joinField(plan.revision)) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 12, color: "#a2a2a2", marginBottom: 8 }}>
          {joinField(plan.certification) && <span><b style={{ color: "#a2a2a2" }}>Certification:</b> {cleanText(joinField(plan.certification))}</span>}
          {joinField(plan.revision) && <span><b style={{ color: "#727272" }}>Revision:</b> {cleanText(joinField(plan.revision))}</span>}
        </div>
      )}

      {plan.checkpoint?.length > 0 && (
        <div style={{ fontSize: 12, color: "#a2a2a2", marginBottom: 8 }}>
          <b style={{ color: "#727272" }}>Checkpoint:</b> {cleanText(joinField(plan.checkpoint))}
        </div>
      )}

      {dsaResolved.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: 12, marginBottom: 8 }}>
          {dsaResolved.map((r, i) => (
            <span key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{
                fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4,
                color: DIFFICULTY_COLORS[r.difficulty] || "#a2a2a2",
                background: `${DIFFICULTY_COLORS[r.difficulty] || "#a2a2a2"}1A`,
              }}>
                {r.difficulty}
              </span>
              <span style={{ color: "#a2a2a2" }}>{r.topic}</span>
              {r.leetcodeUrl && (
                <a href={r.leetcodeUrl} target="_blank" rel="noreferrer" style={{ color: "#e4e4e4", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 2 }}>
                  LeetCode <ExternalLink size={10} />
                </a>
              )}
              {r.hackerrankUrl && (
                <a href={r.hackerrankUrl} target="_blank" rel="noreferrer" style={{ color: "#f4f4f4", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 2 }}>
                  HackerRank <ExternalLink size={10} />
                </a>
              )}
            </span>
          ))}
        </div>
      )}

      {plan.weeklyMiniProject?.length > 0 && (
        <div style={{ fontSize: 12, color: "#f4f4f4", marginBottom: 6 }}>
          <b>Weekly Mini Project:</b> {cleanText(joinField(plan.weeklyMiniProject))}
        </div>
      )}

      {plan.weeklyAssessment?.length > 0 && (
        <div style={{ fontSize: 12, color: "var(--text-secondary)" }}>
          <b>Weekly Assessment:</b> {cleanText(joinField(plan.weeklyAssessment))}
        </div>
      )}
    </Wrapper>
  );
}

function DayRow({ plan, isToday, done, onMarkDone, onUndo, isTrackComplete, onToggleTrack }) {
  const [expanded, setExpanded] = useState(false);
  const date = dateForDay(plan.day);
  const dateLabel = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  const tasksDone = TRACK_DEFS.filter((t) => isTrackComplete?.(plan.day, t.key)).length;

  return (
    <div
      id={`day-${plan.day}`}
      style={{
        padding: "12px 16px", borderBottom: "1px solid rgba(255,255,255,0.04)",
        background: isToday ? "rgba(244, 244, 244,0.05)" : "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={done ? onUndo : onMarkDone} className="btn-icon-ghost" title={done ? "Undo" : "Mark complete"}>
          {done ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={19} color="#f4f4f4" strokeWidth={2} /> : <HugeiconsIcon icon={CircleIcon} size={19} color="#535353" strokeWidth={1.8} />}
        </button>

        <div onClick={() => setExpanded((v) => !v)} style={{ flex: 1, minWidth: 0, cursor: "pointer" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: isToday ? "#e4e4e4" : "#a2a2a2" }}>
              Day {plan.day}
            </span>
            <span style={{ fontSize: 11, color: "#535353" }}>{dateLabel}</span>
            {isToday && (
              <span style={{ fontSize: 9, fontWeight: 700, color: "#e4e4e4", background: "rgba(244, 244, 244,0.1)", padding: "2px 6px", borderRadius: 4 }}>
                TODAY
              </span>
            )}
            <span style={{ fontSize: 9, fontWeight: 700, color: tasksDone === 4 ? "#f4f4f4" : "#727272" }}>
              {tasksDone}/4 tasks
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: done ? "#727272" : "#f4f4f4", marginTop: 3, textDecoration: done ? "line-through" : "none" }}>
            {cleanText(plan.focus)}
          </div>
        </div>

        <button onClick={() => setExpanded((v) => !v)} className="btn-icon-ghost">
          {expanded ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        </button>
      </div>

      {expanded && (
        <div className="planner-detail-expand" style={{ marginTop: 10, marginLeft: 30 }}>
          <div className="track-grid-4">
            {TRACK_DEFS.map((t) => (
              <TrackLine
                key={t.key}
                icon={<HugeiconsIcon icon={t.icon} size={13} color={t.color} strokeWidth={1.8} />}
                label={t.label}
                text={cleanText(joinField(plan[TRACK_FIELD[t.key]]))}
                done={isTrackComplete ? isTrackComplete(plan.day, t.key) : false}
                onToggle={() => onToggleTrack?.(t.key)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function TrackLine({ icon, label, text, done, onToggle }) {
  return (
    <div
      onClick={onToggle}
      style={{
        display: "flex", gap: 8, alignItems: "flex-start", cursor: "pointer",
        padding: "10px 12px", borderRadius: 8,
        background: done ? "rgba(244, 244, 244,0.06)" : "rgba(255,255,255,0.02)",
        border: done ? "1px solid rgba(244, 244, 244,0.2)" : "1px solid rgba(255,255,255,0.05)",
      }}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onToggle?.(); }}
        className="btn-icon-ghost"
        style={{ padding: 0, marginTop: 1 }}
      >
        {done ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={15} color="#f4f4f4" strokeWidth={2} /> : <HugeiconsIcon icon={CircleIcon} size={15} color="#535353" strokeWidth={1.8} />}
      </button>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          {icon}
          <span style={{ fontSize: 9, fontWeight: 700, color: "#727272", letterSpacing: "0.05em" }}>{label.toUpperCase()}</span>
        </div>
        <div style={{
          fontSize: 12, color: done ? "#727272" : "#e4e4e4", marginTop: 4, lineHeight: 1.45,
          textDecoration: done ? "line-through" : "none",
        }}>
          {text}
        </div>
      </div>
    </div>
  );
}

function ProgressBar({ pct, color }) {
  return (
    <div style={{ height: 6, borderRadius: 6, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", background: color, borderRadius: 6, transition: "width 0.45s cubic-bezier(0.22, 1, 0.36, 1)" }} />
    </div>
  );
}
