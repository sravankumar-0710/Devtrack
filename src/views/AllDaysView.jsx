import { useMemo, useState, useRef, useEffect, useCallback } from "react";
import {
  CalendarRange, CheckCircle2, Circle, ChevronDown, ChevronRight, ChevronLeft,
  Search, BookOpen, Code2, Brain, Wrench, X, Undo2, ExternalLink, Calendar,
} from "lucide-react";
import { Card } from "../components/Card";
import { PLAN_365, getPlanStartDate, dateForDay, todayDayNum, joinField } from "../data/curriculum365";
import { classifyDsaTopic } from "../data/dsaTopicGuide";

const DIFFICULTY_COLORS = { Easy: "#6EE7B7", Medium: "#FCD34D", Hard: "#FCA5A5", Mixed: "#C4B5FD" };
const TRACK_FIELD = { t1: "learn", t2: "practice", t3: "dsaTopic", t4: "project" };
const groupLabel = (d) => `Volume ${d.volume} — ${d.volumeTitle}`;
const cleanText = (s) => (typeof s === "string" ? s.replace(/`/g, "") : s);

const TRACK_DEFS = [
  { key: "t1", icon: BookOpen, label: "Learn",    color: "#93C5FD" },
  { key: "t2", icon: Code2,    label: "Practice", color: "#6EE7B7" },
  { key: "t3", icon: Brain,    label: "DSA",      color: "#FCD34D" },
  { key: "t4", icon: Wrench,   label: "Project",  color: "#FB923C" },
];

// Must match .planner-col width (210px) + .planner-hscroll gap (12px)
const COL_WIDTH = 210;
const COL_GAP = 12;
const COL_STRIDE = COL_WIDTH + COL_GAP;
const WINDOW_OVERSCAN = 10; // extra columns rendered on each side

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

  const [viewMode, setViewMode] = useState("week"); // week | volume
  const [selectedDayNum, setSelectedDayNum] = useState(clampedToday);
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

  // Land reliably with Today as the FIRST column on initial open
  useEffect(() => {
    if (viewMode !== "week" || hasAutoScrolled.current) return;
    hasAutoScrolled.current = true;
    const run = () => scrollToDay(clampedToday, false);
    const r1 = requestAnimationFrame(run);
    const t1 = setTimeout(run, 80);
    const t2 = setTimeout(run, 240);
    return () => {
      cancelAnimationFrame(r1);
      clearTimeout(t1);
      clearTimeout(t2);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewMode]);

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

  const shiftDays = (deltaDays) => {
    const el = scrollerRef.current;
    if (!el) return;
    const base = animRafRef.current ? targetScrollRef.current : el.scrollLeft;
    startLerp(base + deltaDays * COL_STRIDE);
  };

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
      setTimeout(() => scrollToDay(dayNum, true), 20);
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
      <Card style={{ padding: "22px 24px" }}>
        {/* Header row */}
        <div className="planner-header" style={{ marginBottom: 16 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
              <CalendarRange size={16} color="#6EE7B7" />
              <h1 className="page-title">Study Planner</h1>
            </div>
            <div style={{ fontSize: 12, color: "#64748B" }}>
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
              <Calendar size={12} color="#94A3B8" style={{ flexShrink: 0 }} />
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
              <span style={{ fontSize: 10, fontWeight: 700, color: "#64748B" }}>DAY</span>
              <input
                type="number"
                min={1}
                max={365}
                value={dayNumInput}
                onChange={(e) => setDayNumInput(e.target.value)}
                placeholder="1–365"
                style={{
                  width: 50, background: "transparent", border: "none", outline: "none",
                  padding: 0, fontSize: 11, fontWeight: 700, color: "#E2E8F0", fontFamily: "inherit",
                }}
              />
              <button
                type="submit"
                style={{
                  border: "none", background: "rgba(110,231,183,0.14)", color: "#6EE7B7",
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
                <span style={{ fontSize: 11, fontWeight: 700, color: "#E2E8F0", minWidth: 112, textAlign: "center", whiteSpace: "nowrap" }}>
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
        <div className="toolbar-row" style={{ marginBottom: 16 }}>
          <div className="search-box" style={{ flex: "1 1 200px" }}>
            <Search size={12} color="#64748B" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter tasks, days, or topics..."
            />
            {query && (
              <button className="btn-icon-ghost" onClick={() => setQuery("")}><X size={12} /></button>
            )}
          </div>

          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {[
              { id: "all", label: "All" },
              { id: "done", label: "Done" },
              { id: "missed", label: "Missed" },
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
            <div style={{ textAlign: "center", padding: "48px 16px", color: "#64748B", fontSize: 13 }}>
              No days match this search or filter.
            </div>
          ) : (
            <div ref={scrollerRef} onScroll={handleScroll} className="planner-hscroll">
              {leftSpacer > 0 && <div style={{ flex: `0 0 ${leftSpacer - COL_GAP}px` }} aria-hidden="true" />}

              {windowedDays.map((d) => {
                const date = dateForDay(d.day);
                const weekday = date.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase();
                const dateNum = date.getDate();
                const monthShort = date.toLocaleDateString(undefined, { month: "short" }).toUpperCase();
                const isToday = d.day === todayNum;
                const isSelected = selectedDayNum === d.day;
                const done = isDayComplete ? isDayComplete(d.day) : !!completedDays[d.day];
                const tasksDone = TRACK_DEFS.filter((t) => isTrackComplete?.(d.day, t.key)).length;

                return (
                  <div
                    key={d.day}
                    className={`planner-col ${isToday ? "planner-col-today" : ""} ${isSelected ? "planner-col-selected" : ""}`}
                  >
                    <div
                      onClick={() => {
                        setSelectedDayNum(d.day);
                        setDateInput(toDateInputValue(date));
                      }}
                      className="planner-day-head"
                    >
                      <div>
                        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", color: isToday ? "#6EE7B7" : "#64748B" }}>
                          {weekday} · {monthShort}
                        </div>
                        <div style={{ display: "flex", alignItems: "baseline", gap: 6, marginTop: 2 }}>
                          <span style={{ fontSize: 22, fontWeight: 700, color: isToday ? "#6EE7B7" : "#fff", lineHeight: 1 }}>
                            {dateNum}
                          </span>
                          <span style={{ fontSize: 10, fontWeight: 700, color: "#64748B" }}>D{d.day}</span>
                        </div>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          done ? markDayIncomplete?.(d.day) : markDayComplete?.(d.day);
                        }}
                        className="btn-icon-ghost"
                        title={done ? "Undo — mark day incomplete" : "Mark day complete"}
                      >
                        {done ? <CheckCircle2 size={18} color="#6EE7B7" /> : <Circle size={18} color="#475569" />}
                      </button>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6 }}>
                      {isToday && (
                        <span style={{ fontSize: 8, fontWeight: 700, color: "#6EE7B7", background: "rgba(110,231,183,0.12)", padding: "2px 5px", borderRadius: 4 }}>
                          TODAY
                        </span>
                      )}
                      {d.dayType === "sunday" && (
                        <span style={{ fontSize: 8, fontWeight: 700, color: "#C4B5FD", background: "rgba(196,181,253,0.12)", padding: "2px 5px", borderRadius: 4 }}>
                          DEEP WORK
                        </span>
                      )}
                      <span style={{ fontSize: 9, fontWeight: 700, color: tasksDone === 4 ? "#6EE7B7" : "#64748B", marginLeft: "auto" }}>
                        {tasksDone}/4
                      </span>
                    </div>

                    <div
                      onClick={() => {
                        setSelectedDayNum(d.day);
                        setDateInput(toDateInputValue(date));
                      }}
                      title={d.focus}
                      style={{
                        fontSize: 11.5, fontWeight: 600,
                        color: done ? "#64748B" : "#E2E8F0",
                        textDecoration: done ? "line-through" : "none",
                        lineHeight: 1.35, marginBottom: 10, cursor: "pointer",
                        display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                        minHeight: 32,
                      }}
                    >
                      {cleanText(d.focus)}
                    </div>

                    <div className="planner-col-tasks">
                      {TRACK_DEFS.map((t) => {
                        const Icon = t.icon;
                        const tDone = isTrackComplete ? isTrackComplete(d.day, t.key) : false;
                        const text = cleanText(joinField(d[TRACK_FIELD[t.key]]));
                        if (!text) return null;
                        return (
                          <div
                            key={t.key}
                            onClick={() => toggleTrackComplete?.(d.day, t.key)}
                            title={text}
                            className="planner-card-task"
                            style={{
                              borderColor: tDone ? "rgba(110,231,183,0.28)" : "rgba(255,255,255,0.07)",
                              background: tDone ? "rgba(110,231,183,0.07)" : "rgba(255,255,255,0.03)",
                            }}
                          >
                            <div style={{ display: "flex", alignItems: "flex-start", gap: 7 }}>
                              <div style={{ marginTop: 1, flexShrink: 0 }}>
                                {tDone ? <CheckCircle2 size={13} color="#6EE7B7" /> : <Circle size={13} color="#475569" />}
                              </div>
                              <div style={{ minWidth: 0, flex: 1 }}>
                                <div style={{
                                  fontSize: 11, color: tDone ? "#64748B" : "#E2E8F0",
                                  textDecoration: tDone ? "line-through" : "none",
                                  lineHeight: 1.35, marginBottom: 6,
                                  display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                                }}>
                                  {text}
                                </div>
                                <span style={{
                                  display: "inline-flex", alignItems: "center", gap: 3,
                                  fontSize: 8.5, fontWeight: 700, color: t.color, letterSpacing: "0.04em",
                                }}>
                                  <Icon size={9} /> {t.label.toUpperCase()}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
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
                      {open ? <ChevronDown size={15} color="#64748B" /> : <ChevronRight size={15} color="#64748B" />}
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: "#fff", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                          {stage}
                        </div>
                        <div style={{ fontSize: 11, color: "#64748B", marginTop: 1 }}>
                          Days {days[0].day}–{days[days.length - 1].day} · {stageDone}/{days.length} complete
                        </div>
                      </div>
                    </div>
                    <div style={{ width: 90, flexShrink: 0 }}>
                      <ProgressBar pct={days.length ? Math.round((stageDone / days.length) * 100) : 0} color="#6EE7B7" />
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

      {viewMode === "week" && selectedPlan && (
        <div className="planner-detail-expand">
          <DayDetailPanel
            plan={selectedPlan}
            done={isDayComplete ? isDayComplete(selectedPlan.day) : !!completedDays[selectedPlan.day]}
            onMarkDone={() => markDayComplete?.(selectedPlan.day)}
            onUndo={() => markDayIncomplete?.(selectedPlan.day)}
            isTrackComplete={isTrackComplete}
            onToggleTrack={(trackKey) => toggleTrackComplete?.(selectedPlan.day, trackKey)}
          />
        </div>
      )}
    </div>
  );
}

// ─── SUB-COMPONENTS ─────────────────────────────────────────────────────────

function DayDetailPanel({ plan, done, onMarkDone, onUndo, isTrackComplete, onToggleTrack }) {
  const date = dateForDay(plan.day);
  const dateLabel = date.toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric", year: "numeric" });
  const dsaResolved = (plan.dsaTopic || []).map(classifyDsaTopic).filter(Boolean);

  return (
    <Card style={{ marginTop: 18, padding: "20px 24px" }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
        <div>
          <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.08em", color: "#64748B", marginBottom: 4 }}>
            DAY {plan.day} · {dateLabel.toUpperCase()} · {groupLabel(plan)}
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "#fff" }}>{cleanText(plan.focus)}</div>
          <div style={{ fontSize: 11, color: "#64748B", marginTop: 2 }}>
            Week {plan.week} — {cleanText(plan.weekTitle)}
            {plan.dsaTarget != null ? ` · DSA ${plan.dsaRunningTotal}/${plan.dsaYearTotal}` : ""}
          </div>
        </div>

        <button onClick={done ? onUndo : onMarkDone} className={done ? "btn-surface" : "btn-accent-soft"} style={done ? { color: "#FB923C", borderColor: "rgba(251,146,60,0.4)" } : undefined}>
          {done ? <><Undo2 size={12} /> Undo day</> : <><CheckCircle2 size={12} /> Mark day complete</>}
        </button>
      </div>

      <div className="track-grid-4" style={{ marginBottom: 12 }}>
        {TRACK_DEFS.map((t) => {
          const Icon = t.icon;
          return (
            <TrackLine
              key={t.key}
              icon={<Icon size={12} color={t.color} />}
              label={t.label}
              text={cleanText(joinField(plan[TRACK_FIELD[t.key]]))}
              done={isTrackComplete ? isTrackComplete(plan.day, t.key) : false}
              onToggle={() => onToggleTrack?.(t.key)}
            />
          );
        })}
      </div>

      {(joinField(plan.certification) || joinField(plan.revision)) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 14, fontSize: 12, color: "#94A3B8", marginBottom: 8 }}>
          {joinField(plan.certification) && <span><b style={{ color: "#C4B5FD" }}>Certification:</b> {cleanText(joinField(plan.certification))}</span>}
          {joinField(plan.revision) && <span><b style={{ color: "#64748B" }}>Revision:</b> {cleanText(joinField(plan.revision))}</span>}
        </div>
      )}

      {plan.checkpoint?.length > 0 && (
        <div style={{ fontSize: 12, color: "#94A3B8", marginBottom: 8 }}>
          <b style={{ color: "#64748B" }}>Checkpoint:</b> {cleanText(joinField(plan.checkpoint))}
        </div>
      )}

      {dsaResolved.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, fontSize: 12, marginBottom: 8 }}>
          {dsaResolved.map((r, i) => (
            <span key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{
                fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4,
                color: DIFFICULTY_COLORS[r.difficulty] || "#94A3B8",
                background: `${DIFFICULTY_COLORS[r.difficulty] || "#94A3B8"}1A`,
              }}>
                {r.difficulty}
              </span>
              <span style={{ color: "#94A3B8" }}>{r.topic}</span>
              {r.leetcodeUrl && (
                <a href={r.leetcodeUrl} target="_blank" rel="noreferrer" style={{ color: "#FCD34D", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 2 }}>
                  LeetCode <ExternalLink size={10} />
                </a>
              )}
              {r.hackerrankUrl && (
                <a href={r.hackerrankUrl} target="_blank" rel="noreferrer" style={{ color: "#6EE7B7", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 2 }}>
                  HackerRank <ExternalLink size={10} />
                </a>
              )}
            </span>
          ))}
        </div>
      )}

      {plan.weeklyMiniProject?.length > 0 && (
        <div style={{ fontSize: 12, color: "#6EE7B7", marginBottom: 6 }}>
          <b>Weekly Mini Project:</b> {cleanText(joinField(plan.weeklyMiniProject))}
        </div>
      )}

      {plan.weeklyAssessment?.length > 0 && (
        <div style={{ fontSize: 12, color: "#C4B5FD" }}>
          <b>Weekly Assessment:</b> {cleanText(joinField(plan.weeklyAssessment))}
        </div>
      )}
    </Card>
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
        background: isToday ? "rgba(252,211,77,0.05)" : "none",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        <button onClick={done ? onUndo : onMarkDone} className="btn-icon-ghost" title={done ? "Undo" : "Mark complete"}>
          {done ? <CheckCircle2 size={18} color="#6EE7B7" /> : <Circle size={18} color="#475569" />}
        </button>

        <div onClick={() => setExpanded((v) => !v)} style={{ flex: 1, minWidth: 0, cursor: "pointer" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: isToday ? "#FCD34D" : "#94A3B8" }}>
              Day {plan.day}
            </span>
            <span style={{ fontSize: 11, color: "#475569" }}>{dateLabel}</span>
            {isToday && (
              <span style={{ fontSize: 9, fontWeight: 700, color: "#FCD34D", background: "rgba(252,211,77,0.1)", padding: "2px 6px", borderRadius: 4 }}>
                TODAY
              </span>
            )}
            <span style={{ fontSize: 9, fontWeight: 700, color: tasksDone === 4 ? "#6EE7B7" : "#64748B" }}>
              {tasksDone}/4 tasks
            </span>
          </div>
          <div style={{ fontSize: 12.5, color: done ? "#64748B" : "#E2E8F0", marginTop: 3, textDecoration: done ? "line-through" : "none" }}>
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
            {TRACK_DEFS.map((t) => {
              const Icon = t.icon;
              return (
                <TrackLine
                  key={t.key}
                  icon={<Icon size={12} color={t.color} />}
                  label={t.label}
                  text={cleanText(joinField(plan[TRACK_FIELD[t.key]]))}
                  done={isTrackComplete ? isTrackComplete(plan.day, t.key) : false}
                  onToggle={() => onToggleTrack?.(t.key)}
                />
              );
            })}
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
        background: done ? "rgba(110,231,183,0.06)" : "rgba(255,255,255,0.02)",
        border: done ? "1px solid rgba(110,231,183,0.2)" : "1px solid rgba(255,255,255,0.05)",
      }}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onToggle?.(); }}
        className="btn-icon-ghost"
        style={{ padding: 0, marginTop: 1 }}
      >
        {done ? <CheckCircle2 size={14} color="#6EE7B7" /> : <Circle size={14} color="#475569" />}
      </button>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
          {icon}
          <span style={{ fontSize: 9, fontWeight: 700, color: "#64748B", letterSpacing: "0.05em" }}>{label.toUpperCase()}</span>
        </div>
        <div style={{
          fontSize: 12, color: done ? "#64748B" : "#CBD5E1", marginTop: 4, lineHeight: 1.45,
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
