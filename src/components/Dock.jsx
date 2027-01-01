import { useEffect, useRef, useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  DashboardSquare01Icon,
  Calendar03Icon,
  Timer02Icon,
  CalendarCheckIn01Icon,
  Route01Icon,
  SourceCodeIcon,
  Note01Icon,
  MoreHorizontalIcon,
  Settings01Icon,
  Award01Icon,
  Mortarboard01Icon,
  LibraryIcon,
  ChartLineData01Icon,
  SidebarLeftIcon,
  PinIcon,
} from "@hugeicons/core-free-icons";
import { fmtDuration } from "../utils/helpers";
import "./Dock.css";

const PRIMARY_ITEMS = [
  { id: "dashboard", label: "Dashboard", icon: DashboardSquare01Icon },
  { id: "today",     label: "Today",     icon: Calendar03Icon },
  { id: "timer",     label: "Timer",     icon: Timer02Icon },
  { id: "allDays",   label: "All Days",  icon: CalendarCheckIn01Icon },
  { id: "roadmap",   label: "Roadmap",   icon: Route01Icon },
  { id: "projects",  label: "Projects",  icon: SourceCodeIcon },
  { id: "notes",     label: "Notes",     icon: Note01Icon },
];

const MORE_ITEMS = [
  { id: "certifications", label: "Certifications", icon: Award01Icon },
  { id: "placement",      label: "Placement",      icon: Mortarboard01Icon },
  { id: "library",        label: "Library",        icon: LibraryIcon },
  { id: "insights",       label: "Insights",       icon: ChartLineData01Icon },
];

const MORE_IDS = new Set(MORE_ITEMS.map((i) => i.id));

/**
 * Auto-hiding magnifying bottom Dock — springs into view when hovering
 * near the bottom edge of the screen and gives access to all 14 views.
 */
export default function Dock({
  view,
  setView,
  todaySeconds = 0,
  dailyGoalSeconds = 0,
  missedDaysCount = 0,
  pinned = false,
  onTogglePin,
  onSwitchToSidebar,
}) {
  const wrapRef = useRef(null);
  const itemRefs = useRef([]);
  const hideTimerRef = useRef(null);
  const moreOpenRef = useRef(false);
  const pinnedRef = useRef(pinned);
  const scaleRafRef = useRef(0);
  const [visible, setVisible] = useState(pinned);
  const [moreOpen, setMoreOpen] = useState(false);
  const [seenHint, setSeenHint] = useState(() => {
    try { return localStorage.getItem("devtrack_dock_seen") === "1"; }
    catch { return false; }
  });

  useEffect(() => {
    moreOpenRef.current = moreOpen;
  }, [moreOpen]);

  useEffect(() => {
    pinnedRef.current = pinned;
    if (pinned) setVisible(true);
  }, [pinned]);

  const markSeen = () => {
    if (seenHint) return;
    setSeenHint(true);
    try { localStorage.setItem("devtrack_dock_seen", "1"); } catch { /* ignore */ }
  };

  const pct = dailyGoalSeconds > 0
    ? Math.min(100, Math.round((todaySeconds / dailyGoalSeconds) * 100))
    : 0;

  const resetTransforms = () => {
    itemRefs.current.forEach((el) => {
      if (el) el.style.transform = "";
    });
  };

  const show = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setVisible((v) => (v ? v : true));
    markSeen();
  };

  const scheduleHide = () => {
    if (moreOpenRef.current || pinnedRef.current) return;
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (!pinnedRef.current && !moreOpenRef.current) {
        setVisible(false);
        resetTransforms();
      }
    }, 65);
  };

  // Reveal dock near bottom edge; hide with a brief, smooth exit transition
  useEffect(() => {
    const onMove = (e) => {
      if (pinnedRef.current) return;
      const fromBottom = window.innerHeight - e.clientY;
      if (fromBottom <= 44) {
        if (hideTimerRef.current) {
          clearTimeout(hideTimerRef.current);
          hideTimerRef.current = null;
        }
        setVisible((v) => (v ? v : true));
        setSeenHint((s) => {
          if (!s) { try { localStorage.setItem("devtrack_dock_seen", "1"); } catch { /* ignore */ } }
          return true;
        });
      } else if (!moreOpenRef.current && wrapRef.current && !wrapRef.current.contains(e.target)) {
        if (!hideTimerRef.current) {
          hideTimerRef.current = setTimeout(() => {
            hideTimerRef.current = null;
            if (!pinnedRef.current && !moreOpenRef.current) {
              setVisible(false);
              itemRefs.current.forEach((el) => { if (el) el.style.transform = ""; });
            }
          }, 65);
        }
      }
    };
    const onDown = (e) => {
      if (moreOpenRef.current && wrapRef.current && !wrapRef.current.contains(e.target)) {
        setMoreOpen(false);
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
      if (scaleRafRef.current) cancelAnimationFrame(scaleRafRef.current);
    };
  }, []);

  // Direct DOM magnification in rAF (zero React re-renders during hover)
  const handleDockMove = (e) => {
    show();
    const mx = e.clientX;
    if (scaleRafRef.current) cancelAnimationFrame(scaleRafRef.current);
    scaleRafRef.current = requestAnimationFrame(() => {
      scaleRafRef.current = 0;
      itemRefs.current.forEach((el) => {
        if (!el) return;
        const r = el.getBoundingClientRect();
        const dist = Math.abs(mx - (r.left + r.width / 2));
        const t = Math.max(0, 1 - dist / 120);
        const scale = 1 + 0.32 * (t * t);
        const lift = (scale - 1) * -12;
        el.style.transform = scale > 1.002 ? `translateY(${lift.toFixed(1)}px) scale(${scale.toFixed(3)})` : "";
      });
    });
  };

  const handleDockLeave = () => {
    if (scaleRafRef.current) {
      cancelAnimationFrame(scaleRafRef.current);
      scaleRafRef.current = 0;
    }
    resetTransforms();
    scheduleHide();
  };

  const navigate = (id) => {
    setView?.(id);
    setMoreOpen(false);
  };

  const moreIdx = PRIMARY_ITEMS.length;
  const settingsIdx = PRIMARY_ITEMS.length + 1;
  const moreActive = MORE_IDS.has(view);

  return (
    <div
      ref={wrapRef}
      className={`dt-dock-root ${pinned || visible || moreOpen ? "dt-dock-root-open" : ""} ${pinned ? "dt-dock-root-pinned" : ""}`}
      aria-label="Bottom navigation dock"
      onPointerEnter={show}
      onPointerLeave={scheduleHide}
    >
      {/* Subtle resting cue handle along the bottom edge */}
      <div className="dt-dock-handle" aria-hidden="true">
        {!pinned && !seenHint && <span className="dt-dock-hint">Hover for navigation</span>}
      </div>

      {/* Hover trigger zone at bottom */}
      <div className="dt-dock-trigger" aria-hidden="true" />

      {/* Popover menu for secondary views + Daily Goal */}
      {moreOpen && (
        <div className="dt-dock-popover" role="menu">
          <div className="dt-dock-popover-grid">
            {MORE_ITEMS.map(({ id, label, icon }) => {
              const active = view === id;
              return (
                <button
                  key={id}
                  role="menuitem"
                  onClick={() => navigate(id)}
                  className={`dt-dock-popover-item ${active ? "dt-dock-popover-item-active" : ""}`}
                >
                  <HugeiconsIcon icon={icon} size={15} strokeWidth={1.8} />
                  <span>{label}</span>
                </button>
              );
            })}
          </div>

          <div className="dt-dock-goal">
            <div style={{ display: "flex", justifyContent: "space-between", fontSize: 10.5, fontWeight: 700, marginBottom: 6 }}>
              <span style={{ color: "#a3a3a3", letterSpacing: "0.06em" }}>DAILY GOAL</span>
              <span className="mono-num" style={{ color: "#ffffff" }}>
                {fmtDuration(todaySeconds)} / {fmtDuration(dailyGoalSeconds)}
              </span>
            </div>
            <div style={{ height: 4, borderRadius: 4, background: "#242424", overflow: "hidden" }}>
              <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg, var(--red-oxblood), var(--red-core), var(--red-bright))", borderRadius: 4, transition: "width 0.35s ease" }} />
            </div>
          </div>

          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            {onTogglePin && (
              <button
                onClick={onTogglePin}
                className="dt-dock-popover-item"
                style={{ flex: 1, justifyContent: "center", borderColor: pinned ? "rgba(220,38,38,0.45)" : "#262626", color: pinned ? "#fca5a5" : "#c4c4c4" }}
              >
                <HugeiconsIcon icon={PinIcon} size={14} strokeWidth={1.8} />
                <span>{pinned ? "Auto-hide" : "Pin Dock"}</span>
              </button>
            )}
            {onSwitchToSidebar && (
              <button
                onClick={() => { setMoreOpen(false); onSwitchToSidebar(); }}
                className="dt-dock-popover-item"
                style={{ flex: 1, justifyContent: "center", borderColor: "#262626", color: "#c4c4c4" }}
              >
                <HugeiconsIcon icon={SidebarLeftIcon} size={14} strokeWidth={1.8} />
                <span>Sidebar</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Dock pill */}
      <div
        className="dt-dock-wrap"
        onPointerMove={handleDockMove}
        onPointerLeave={handleDockLeave}
      >
        <div className="dt-dock">
          {PRIMARY_ITEMS.map(({ id, label, icon }, idx) => {
            const active = view === id;
            const showBadge = id === "allDays" && missedDaysCount > 0;
            return (
              <button
                key={id}
                ref={(el) => { itemRefs.current[idx] = el; }}
                onClick={() => navigate(id)}
                aria-label={label}
                className={`dt-dock-item ${active ? "dt-dock-item-active" : ""}`}
              >
                <HugeiconsIcon icon={icon} size={19} strokeWidth={1.85} />
                {showBadge && <span className="dt-dock-badge">{missedDaysCount}</span>}
                <span className="dt-dock-label">{label}</span>
                {active && <span className="dt-dock-dot" />}
              </button>
            );
          })}

          <span className="dt-dock-sep" aria-hidden="true" />

          {/* More menu */}
          <button
            ref={(el) => { itemRefs.current[moreIdx] = el; }}
            onClick={() => { show(); setMoreOpen((v) => !v); }}
            aria-label="More sections"
            aria-expanded={moreOpen}
            className={`dt-dock-item ${moreActive || moreOpen ? "dt-dock-item-active" : ""}`}
          >
            <HugeiconsIcon icon={MoreHorizontalIcon} size={19} strokeWidth={1.85} />
            <span className="dt-dock-label">More</span>
            {moreActive && <span className="dt-dock-dot" />}
          </button>

          {/* Settings */}
          <button
            ref={(el) => { itemRefs.current[settingsIdx] = el; }}
            onClick={() => navigate("settings")}
            aria-label="Settings"
            className={`dt-dock-item ${view === "settings" ? "dt-dock-item-active" : ""}`}
          >
            <HugeiconsIcon icon={Settings01Icon} size={19} strokeWidth={1.85} />
            <span className="dt-dock-label">Settings</span>
            {view === "settings" && <span className="dt-dock-dot" />}
          </button>
        </div>
      </div>
    </div>
  );
}
