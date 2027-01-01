import { useState, useEffect } from "react";
import { LogOut, Menu, Clock, Flame, Home, HardDrive } from "lucide-react";
import { NAV_ITEMS, CONSISTENCY_NAV_ITEMS } from "../data/constants";
import { fmtDuration } from "../utils/helpers";

const VIEW_LABELS = Object.fromEntries(
  [...NAV_ITEMS, ...CONSISTENCY_NAV_ITEMS].map(({ id, label }) => [id, label])
);

function formatClock(date) {
  const dayStr = date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const timeStr = date.toLocaleTimeString(undefined, { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return { dayStr, timeStr };
}

/**
 * Header — slim sticky top bar placed to the right of the Sidebar.
 *
 * Props:
 *   view          {string}
 *   setView       {fn}
 *   streak        {number}
 *   todaySeconds  {number}
 *   user          {object}  Firebase user
 *   logout        {fn}
 *   onOpenMenu    {fn}      opens sidebar drawer on mobile
 */
export function Header({ view, setView, streak, todaySeconds, user, logout, onOpenMenu }) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  const { dayStr, timeStr } = formatClock(now);
  const title = VIEW_LABELS[view] || "Dashboard";

  return (
    <header className="app-topbar">
      {/* Left: mobile menu toggle + active view title + date/time */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
        <button
          className="mobile-menu-btn"
          onClick={onOpenMenu}
          aria-label="Open navigation menu"
        >
          <Menu size={18} />
        </button>

        {view !== "dashboard" && (
          <button
            onClick={() => setView("dashboard")}
            className="btn-accent-soft"
            style={{ padding: "5px 10px", fontSize: 11 }}
            title="Go to Dashboard"
          >
            <Home size={13} /> Home
          </button>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
          <h1 style={{
            fontSize: 15, fontWeight: 700, color: "#fff", margin: 0,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {title}
          </h1>
          <span className="topbar-clock">
            {dayStr} · {timeStr}
          </span>
        </div>
      </div>

      {/* Right: streak, today pill, quick Timer nav, avatar + logout */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, flexShrink: 0 }}>
        <span className="topbar-meta-pill" style={{ color: streak > 0 ? "#FCD34D" : "#64748B" }}>
          <Flame size={12} /> {streak}d
        </span>

        <span style={{
          background: "rgba(110,231,183,0.1)", color: "#6EE7B7",
          border: "1px solid rgba(110,231,183,0.2)",
          padding: "5px 10px", borderRadius: 20, fontSize: 11, fontWeight: 700,
          whiteSpace: "nowrap",
        }}>
          TODAY {fmtDuration(todaySeconds)}
        </span>

        {view !== "timer" && (
          <button
            onClick={() => setView("timer")}
            className="topbar-action-btn"
          >
            <Clock size={12} /> Timer
          </button>
        )}

        {user && (
          <div style={{ display: "flex", alignItems: "center", gap: 8, paddingLeft: 4, borderLeft: "1px solid rgba(255,255,255,0.08)" }}>
            {user.isLocal && (
              <span
                className="topbar-meta-pill"
                title="Data is stored locally in this browser"
                style={{ color: "#93C5FD", padding: "3px 8px", fontSize: 10 }}
              >
                <HardDrive size={11} /> Local
              </span>
            )}
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                style={{ width: 28, height: 28, borderRadius: "50%", border: "1px solid rgba(255,255,255,0.15)" }}
              />
            ) : (
              <div style={{
                width: 28, height: 28, borderRadius: "50%",
                background: "rgba(110,231,183,0.2)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, color: "#6EE7B7", fontWeight: 700,
              }}>
                {user.displayName?.[0] || "U"}
              </div>
            )}
            <button
              onClick={logout}
              title="Sign out"
              style={{
                background: "transparent", border: "none", cursor: "pointer",
                color: "#64748B", padding: 4, borderRadius: 6,
                display: "flex", alignItems: "center",
                transition: "color 0.15s",
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = "#FCA5A5"}
              onMouseLeave={(e) => e.currentTarget.style.color = "#64748B"}
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
