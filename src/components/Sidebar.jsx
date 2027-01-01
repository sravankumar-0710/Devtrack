import { useEffect, useMemo, useRef, useState } from "react";
import {
  BarChart2, Clock, TrendingUp, Settings,
  Target, Map, Award, StickyNote, Library, GraduationCap,
  CalendarDays, Code2,
  CalendarRange, X, PanelLeftClose, PanelLeftOpen, PanelBottom, Pin, PinOff,
} from "lucide-react";
import {
  DashboardSquare01Icon,
  Calendar03Icon,
  Timer02Icon,
  CalendarCheckIn01Icon,
  Route01Icon,
  SourceCodeIcon,
  Award01Icon,
  Mortarboard01Icon,
  LibraryIcon,
  Note01Icon,
  ChartLineData01Icon,
} from "@hugeicons/core-free-icons";
import BranchedMenu from "./BranchedMenu";
import { NAV_ITEMS, CONSISTENCY_NAV_ITEMS } from "../data/constants";
import { fmtDuration } from "../utils/helpers";

const ICONS = {
  dashboard: BarChart2,
  timer: Clock,
  insights: TrendingUp,
  settings: Settings,
  today: CalendarDays,
  allDays: CalendarRange,
  library: Library,
  roadmap: Map,
  projects: Code2,
  certifications: Award,
  notes: StickyNote,
  placement: GraduationCap,
};

const ALL_ITEMS_BY_ID = Object.fromEntries(
  [...NAV_ITEMS, ...CONSISTENCY_NAV_ITEMS].map((item) => [item.id, item])
);

const pick = (ids) => ids.map((id) => ALL_ITEMS_BY_ID[id]).filter(Boolean);

// Ordered by daily workflow relevance
const NAV_GROUPS = [
  {
    label: "OVERVIEW & PLAN",
    items: pick(["dashboard", "today", "timer", "allDays"]),
  },
  {
    label: "CAREER",
    items: pick(["roadmap", "projects", "certifications", "placement"]),
  },
  {
    label: "LEARNING LIBRARY",
    items: pick(["library", "notes"]),
  },
  {
    label: "ANALYTICS",
    items: pick(["insights"]),
  },
];

/**
 * Sidebar — retractable left navigation rail grouped by workflow relevance,
 * with Daily Goal card and Settings pinned at the bottom.
 */
export function Sidebar({
  view,
  setView,
  todaySeconds = 0,
  dailyGoalSeconds = 0,
  completedDaysCount = 0,
  missedDaysCount = 0,
  isOpen = false,
  collapsed = false,
  pinned = false,
  onTogglePin,
  onToggleCollapse,
  onClose,
  onSwitchToDock,
}) {
  const asideRef = useRef(null);
  const hideTimerRef = useRef(null);
  const pinnedRef = useRef(pinned);
  const [hoverVisible, setHoverVisible] = useState(false);
  const [seenHint, setSeenHint] = useState(() => {
    try { return localStorage.getItem("devtrack_sidebar_seen") === "1"; }
    catch { return false; }
  });

  useEffect(() => {
    pinnedRef.current = pinned;
  }, [pinned]);

  const markSeen = () => {
    if (seenHint) return;
    setSeenHint(true);
    try { localStorage.setItem("devtrack_sidebar_seen", "1"); } catch { /* ignore */ }
  };

  const reveal = () => {
    if (hideTimerRef.current) {
      clearTimeout(hideTimerRef.current);
      hideTimerRef.current = null;
    }
    setHoverVisible(true);
    markSeen();
  };

  const scheduleHide = () => {
    if (pinnedRef.current) return;
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    hideTimerRef.current = setTimeout(() => {
      if (!pinnedRef.current) setHoverVisible(false);
    }, 65);
  };

  // Auto-reveal near left edge; hide with a brief, smooth exit transition
  useEffect(() => {
    const onMove = (e) => {
      if (pinnedRef.current) return;
      if (e.clientX <= 24) {
        if (hideTimerRef.current) {
          clearTimeout(hideTimerRef.current);
          hideTimerRef.current = null;
        }
        setHoverVisible((v) => (v ? v : true));
        setSeenHint((s) => {
          if (!s) { try { localStorage.setItem("devtrack_sidebar_seen", "1"); } catch { /* ignore */ } }
          return true;
        });
      } else if (asideRef.current && !asideRef.current.contains(e.target)) {
        if (!hideTimerRef.current) {
          hideTimerRef.current = setTimeout(() => {
            hideTimerRef.current = null;
            if (!pinnedRef.current) setHoverVisible(false);
          }, 65);
        }
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const pct = dailyGoalSeconds > 0
    ? Math.min(100, Math.round((todaySeconds / dailyGoalSeconds) * 100))
    : 0;
  const remaining = Math.max(0, dailyGoalSeconds - todaySeconds);

  const handleSelect = (id) => {
    setView(id);
    onClose?.();
    if (!pinned) setHoverVisible(false);
  };

  const effectiveCollapsed = pinned && collapsed;

  const branchedItems = useMemo(() => [
    {
      label: "Overview & Plan",
      children: [
        { value: "dashboard", label: "Dashboard", icon: DashboardSquare01Icon },
        { value: "today",     label: "Today",     icon: Calendar03Icon },
        { value: "timer",     label: "Timer",     icon: Timer02Icon },
        {
          value: "allDays",
          label: "All Days",
          icon: CalendarCheckIn01Icon,
          badge: missedDaysCount > 0 ? `${missedDaysCount}` : `${completedDaysCount}/365`,
          badgeAlert: missedDaysCount > 0,
        },
      ],
    },
    {
      label: "Career",
      children: [
        { value: "roadmap",        label: "Roadmap",        icon: Route01Icon },
        { value: "projects",       label: "Projects",       icon: SourceCodeIcon },
        { value: "certifications", label: "Certifications", icon: Award01Icon },
        { value: "placement",      label: "Placement",      icon: Mortarboard01Icon },
      ],
    },
    {
      label: "Learning Library",
      children: [
        { value: "library", label: "Library", icon: LibraryIcon },
        { value: "notes",   label: "Notes",   icon: Note01Icon },
      ],
    },
    {
      value: "insights",
      label: "Insights",
      icon: ChartLineData01Icon,
    },
  ], [missedDaysCount, completedDaysCount]);

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      {/* Left-edge auto-hide trigger strip & resting handle when unpinned */}
      {!pinned && (
        <>
          <div className="dt-sidebar-trigger" onPointerEnter={reveal} aria-hidden="true" />
          <div className={`dt-sidebar-handle ${hoverVisible ? "dt-sidebar-handle-hidden" : ""}`} aria-hidden="true">
            {!seenHint && <span className="dt-sidebar-hint">Hover for menu</span>}
          </div>
        </>
      )}

      <aside
        ref={asideRef}
        onPointerEnter={() => { if (!pinned) reveal(); }}
        onPointerLeave={() => { if (!pinned) scheduleHide(); }}
        className={`app-sidebar ${isOpen ? "app-sidebar-open" : ""} ${effectiveCollapsed ? "app-sidebar-collapsed" : ""} ${!pinned ? "app-sidebar-autohide" : ""} ${!pinned && hoverVisible ? "app-sidebar-autohide-open" : ""}`}
      >
        {/* Brand Header + Pin & Retract Toggles */}
        <div className="sidebar-brand">
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, overflow: "hidden" }}>
            <button
              onClick={() => handleSelect("dashboard")}
              title="Go to Dashboard"
              style={{
                width: 34, height: 34, borderRadius: 9, flexShrink: 0, border: "none",
                background: "linear-gradient(135deg, #ffffff 0%, #e5e5e5 100%)",
                boxShadow: "0 0 0 1px rgba(255,255,255,0.1), 0 0 14px rgba(153,27,27,0.28)",
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <TrendingUp size={17} color="#000" />
            </button>
            <div className="sidebar-hide-collapsed" style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14.5, letterSpacing: "0.06em", color: "#fff", lineHeight: 1.2, display: "inline-flex", alignItems: "center", gap: 6 }}>
                DEVTRACK
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--red-core)", boxShadow: "0 0 8px var(--red-bright)" }} />
              </div>
              <div style={{ fontSize: 11, color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                Productivity Tracker
              </div>
            </div>
          </div>

          <div className="sidebar-hide-collapsed" style={{ display: "flex", alignItems: "center", gap: 4 }}>
            {onTogglePin && (
              <button
                className="sidebar-collapse-btn"
                onClick={onTogglePin}
                title={pinned ? "Auto-hide sidebar" : "Pin sidebar open"}
                aria-label={pinned ? "Auto-hide sidebar" : "Pin sidebar open"}
                style={pinned ? { color: "var(--red-rose)", borderColor: "var(--red-crimson)" } : undefined}
              >
                {pinned ? <PinOff size={14} /> : <Pin size={14} />}
              </button>
            )}
            {pinned && (
              <button
                className="sidebar-collapse-btn"
                onClick={onToggleCollapse}
                title="Collapse sidebar"
                aria-label="Collapse sidebar"
              >
                <PanelLeftClose size={15} />
              </button>
            )}
          </div>

          <button
            className="mobile-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        </div>

        {/* Expand button shown cleanly right below logo when collapsed */}
        {effectiveCollapsed && (
          <div style={{ padding: "10px 12px 0", display: "flex", justifyContent: "center" }}>
            <button
              className="sidebar-collapse-btn"
              onClick={onToggleCollapse}
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen size={15} />
            </button>
          </div>
        )}

        {/* Scrollable Navigation: BranchedMenu when expanded, crisp icon rail when collapsed */}
        {effectiveCollapsed ? (
          <nav className="sidebar-nav" aria-label="Main navigation">
            {NAV_GROUPS.map((group) => (
              <div key={group.label} className="sidebar-group">
                {group.items.map(({ id, label }) => {
                  const Icon = ICONS[id] || Target;
                  const active = view === id;
                  return (
                    <button
                      key={id}
                      onClick={() => handleSelect(id)}
                      title={label}
                      className={`sidebar-nav-item ${active ? "sidebar-nav-item-active" : ""}`}
                    >
                      <Icon size={15} style={{ flexShrink: 0 }} />
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        ) : (
          <div className="sidebar-nav" style={{ padding: "14px 14px 14px 16px" }}>
            <BranchedMenu
              items={branchedItems}
              defaultOpen={[0, 1]}
              active={view}
              onSelect={(value) => handleSelect(value)}
              color="#f5f5f5"
              accentColor="#ef4444"
              lineColor="#2e2e2e"
              width={226}
              rowHeight={35}
              indent={36}
              trunk={13}
              radius={9}
              lineWidth={1.5}
              fontSize={13.5}
              drawDuration={380}
              foldDuration={280}
            />
          </div>
        )}

        {/* Pinned Bottom Daily Goal Card + Settings */}
        <div className="sidebar-footer">
          {effectiveCollapsed ? (
            <div
              className="sidebar-goal-mini"
              title={`Daily goal: ${fmtDuration(todaySeconds)} / ${fmtDuration(dailyGoalSeconds)} (${pct}%)`}
            >
              <span style={{ fontSize: 10, fontWeight: 700, color: pct >= 100 ? "#f4f4f4" : "#d4d4d4" }}>
                {pct}%
              </span>
            </div>
          ) : (
            <div className="sidebar-goal-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.06em", color: "#a2a2a2" }}>
                  DAILY GOAL
                </span>
                <span className="mono-num" style={{ fontSize: 11, fontWeight: 700, color: pct >= 100 ? "#f4f4f4" : "#f4f4f4" }}>
                  {fmtDuration(todaySeconds)} / {fmtDuration(dailyGoalSeconds)}
                </span>
              </div>
              <div style={{ height: 5, borderRadius: 4, background: "rgba(255,255,255,0.06)", overflow: "hidden", marginBottom: 7 }}>
                <div style={{
                  width: `${pct}%`,
                  height: "100%",
                  background: "linear-gradient(90deg, var(--red-oxblood), var(--red-core), var(--red-bright))",
                  borderRadius: 4,
                  transition: "width 0.4s ease",
                }} />
              </div>
              <div style={{ fontSize: 11, color: "#727272" }}>
                {dailyGoalSeconds === 0
                  ? "Set a daily target in Settings"
                  : pct >= 100
                    ? "Daily target reached"
                    : `${fmtDuration(remaining)} left to hit today's goal`}
              </div>
            </div>
          )}

          <button
            onClick={() => handleSelect("settings")}
            title={effectiveCollapsed ? "Settings" : undefined}
            className={`sidebar-nav-item ${view === "settings" ? "sidebar-nav-item-active" : ""}`}
            style={{ marginTop: 8 }}
          >
            <Settings size={15} style={{ flexShrink: 0 }} />
            <span className="sidebar-nav-label sidebar-hide-collapsed">Settings</span>
          </button>

          {onSwitchToDock && (
            <button
              onClick={onSwitchToDock}
              title={effectiveCollapsed ? "Switch to Dock navigation" : undefined}
              className="sidebar-nav-item"
              style={{ marginTop: 4, color: "var(--text-muted)" }}
            >
              <PanelBottom size={15} style={{ flexShrink: 0 }} />
              <span className="sidebar-nav-label sidebar-hide-collapsed">Switch to Dock</span>
            </button>
          )}
        </div>
      </aside>
    </>
  );
}
