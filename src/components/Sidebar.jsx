import {
  BarChart2, Clock, TrendingUp, Settings,
  Target, Map, Award, StickyNote, Library, GraduationCap,
  CalendarDays, Code2, BarChart3, Rocket,
  CalendarRange, BookMarked, X, PanelLeftClose, PanelLeftOpen,
} from "lucide-react";
import { NAV_ITEMS, CONSISTENCY_NAV_ITEMS } from "../data/constants";
import { fmtDuration } from "../utils/helpers";

const ICONS = {
  dashboard: BarChart2,
  timer: Clock,
  reports: TrendingUp,
  settings: Settings,
  dailyPlan: CalendarDays,
  allDays: CalendarRange,
  syllabusResources: BookMarked,
  dailyMission: Rocket,
  roadmap: Map,
  projects: Code2,
  certifications: Award,
  resources: Library,
  notes: StickyNote,
  statistics: BarChart3,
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
    items: pick(["dashboard", "timer", "dailyPlan", "dailyMission", "allDays"]),
  },
  {
    label: "CAREER",
    items: pick(["roadmap", "projects", "certifications", "placement"]),
  },
  {
    label: "LEARNING LIBRARY",
    items: pick(["syllabusResources", "resources", "notes"]),
  },
  {
    label: "ANALYTICS",
    items: pick(["reports", "statistics"]),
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
  onToggleCollapse,
  onClose,
}) {
  const pct = dailyGoalSeconds > 0
    ? Math.min(100, Math.round((todaySeconds / dailyGoalSeconds) * 100))
    : 0;
  const remaining = Math.max(0, dailyGoalSeconds - todaySeconds);

  const handleSelect = (id) => {
    setView(id);
    onClose?.();
  };

  return (
    <>
      {isOpen && <div className="sidebar-backdrop" onClick={onClose} />}

      <aside className={`app-sidebar ${isOpen ? "app-sidebar-open" : ""} ${collapsed ? "app-sidebar-collapsed" : ""}`}>
        {/* Brand Header + Retract Toggle */}
        <div className="sidebar-brand">
          <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, overflow: "hidden" }}>
            <button
              onClick={() => (collapsed ? onToggleCollapse?.() : handleSelect("dashboard"))}
              title={collapsed ? "Expand sidebar" : "DEVTRACK"}
              style={{
                width: 34, height: 34, borderRadius: 9, flexShrink: 0, border: "none",
                background: "linear-gradient(135deg,#6EE7B7,#3B82F6)",
                display: "flex", alignItems: "center", justifyContent: "center",
                cursor: "pointer",
              }}
            >
              <TrendingUp size={17} color="#000" />
            </button>
            <div className="sidebar-hide-collapsed" style={{ minWidth: 0 }}>
              <div style={{ fontWeight: 700, fontSize: 14, letterSpacing: "0.06em", color: "#fff", lineHeight: 1.2 }}>
                DEVTRACK
              </div>
              <div style={{ fontSize: 10, color: "#64748B", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                Productivity Tracker
              </div>
            </div>
          </div>

          <button
            className="sidebar-collapse-btn sidebar-hide-collapsed"
            onClick={onToggleCollapse}
            title="Collapse sidebar"
            aria-label="Collapse sidebar"
          >
            <PanelLeftClose size={15} />
          </button>

          <button
            className="mobile-close-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
          >
            <X size={16} />
          </button>
        </div>

        {/* Expand button shown cleanly right below logo when collapsed */}
        {collapsed && (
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

        {/* Scrollable Navigation Groups */}
        <nav className="sidebar-nav" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="sidebar-group">
              <div className="sidebar-group-label sidebar-hide-collapsed">{group.label}</div>
              {group.items.map(({ id, label }) => {
                const Icon = ICONS[id] || Target;
                const active = view === id;
                const badge = id === "allDays"
                  ? (missedDaysCount > 0 ? `${missedDaysCount}` : `${completedDaysCount}/365`)
                  : null;
                const badgeAlert = id === "allDays" && missedDaysCount > 0;

                return (
                  <button
                    key={id}
                    onClick={() => handleSelect(id)}
                    title={collapsed ? label : undefined}
                    className={`sidebar-nav-item ${active ? "sidebar-nav-item-active" : ""}`}
                  >
                    <Icon size={15} style={{ flexShrink: 0 }} />
                    <span className="sidebar-nav-label sidebar-hide-collapsed">{label}</span>
                    {badge && (
                      <span
                        className="sidebar-nav-badge sidebar-hide-collapsed"
                        style={badgeAlert ? { color: "#FCA5A5", background: "rgba(252,165,165,0.12)" } : undefined}
                      >
                        {badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Pinned Bottom Daily Goal Card + Settings */}
        <div className="sidebar-footer">
          {collapsed ? (
            <div
              className="sidebar-goal-mini"
              title={`Daily goal: ${fmtDuration(todaySeconds)} / ${fmtDuration(dailyGoalSeconds)} (${pct}%)`}
            >
              <span style={{ fontSize: 10, fontWeight: 700, color: pct >= 100 ? "#6EE7B7" : "#93C5FD" }}>
                {pct}%
              </span>
            </div>
          ) : (
            <div className="sidebar-goal-card">
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "#94A3B8" }}>
                  DAILY GOAL
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, color: pct >= 100 ? "#6EE7B7" : "#E2E8F0" }}>
                  {fmtDuration(todaySeconds)} / {fmtDuration(dailyGoalSeconds)}
                </span>
              </div>
              <div style={{ height: 5, borderRadius: 4, background: "rgba(255,255,255,0.06)", overflow: "hidden", marginBottom: 7 }}>
                <div style={{
                  width: `${pct}%`,
                  height: "100%",
                  background: pct >= 100 ? "#6EE7B7" : "#93C5FD",
                  borderRadius: 4,
                  transition: "width 0.4s ease",
                }} />
              </div>
              <div style={{ fontSize: 10, color: "#64748B" }}>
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
            title={collapsed ? "Settings" : undefined}
            className={`sidebar-nav-item ${view === "settings" ? "sidebar-nav-item-active" : ""}`}
            style={{ marginTop: 8 }}
          >
            <Settings size={15} style={{ flexShrink: 0 }} />
            <span className="sidebar-nav-label sidebar-hide-collapsed">Settings</span>
          </button>
        </div>
      </aside>
    </>
  );
}
