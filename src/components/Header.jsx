import { useState, useEffect, useRef } from "react";
import { LogOut, Clock, Flame, HardDrive, TrendingUp, Menu, Sun, Moon } from "lucide-react";
import { NAV_ITEMS, CONSISTENCY_NAV_ITEMS } from "../data/constants";

const VIEW_LABELS = Object.fromEntries(
  [...NAV_ITEMS, ...CONSISTENCY_NAV_ITEMS].map(({ id, label }) => [id, label])
);

function formatClock(date) {
  const dayStr = date.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  const timeStr = date.toLocaleTimeString(undefined, { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
  return { dayStr, timeStr };
}

/**
 * Header — clean full-width monochrome top bar with clickable logo.
 */
export function Header({ view, setView, streak, user, logout, navMode = "dock", sidebarPinned = false, theme = "dark", onToggleTheme, onOpenMenu }) {
  const [now, setNow] = useState(() => new Date());
  const [warnOpen, setWarnOpen] = useState(false);
  const warnRef = useRef(null);

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!warnOpen) return;
    const onKey = (e) => { if (e.key === "Escape") setWarnOpen(false); };
    const onDown = (e) => {
      if (warnRef.current && !warnRef.current.contains(e.target)) setWarnOpen(false);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [warnOpen]);

  const handleThemeClick = () => {
    if (theme === "dark") {
      setWarnOpen((v) => !v);
    } else {
      setWarnOpen(false);
      onToggleTheme?.();
    }
  };

  const { dayStr, timeStr } = formatClock(now);
  const title = VIEW_LABELS[view] || "Dashboard";

  return (
    <header className="app-topbar">
      {/* Left: mobile menu (pinned sidebar) or brand logo (dock / auto-hide sidebar) + active view title */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, minWidth: 0 }}>
        {navMode === "sidebar" && (
          <button
            className="mobile-menu-btn"
            onClick={onOpenMenu}
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
        )}
        {(navMode !== "sidebar" || !sidebarPinned) && (
          <>
            <button
              onClick={() => setView("dashboard")}
              title="DevTrack — Dashboard"
              style={{
                display: "flex", alignItems: "center", gap: 9,
                background: "transparent", border: "none", padding: 0, cursor: "pointer",
                flexShrink: 0,
              }}
            >
              <span style={{
                width: 30, height: 30, borderRadius: 8,
                background: "linear-gradient(135deg, #ffffff 0%, #e5e5e5 100%)",
                display: "flex", alignItems: "center", justifyContent: "center",
                boxShadow: "0 0 0 1px rgba(255,255,255,0.1), 0 0 14px rgba(153,27,27,0.28)",
              }}>
                <TrendingUp size={15} color="#000000" />
              </span>
              <span style={{ fontWeight: 700, fontSize: 13.5, letterSpacing: "0.06em", color: "#ffffff", display: "inline-flex", alignItems: "center", gap: 6 }}>
                DEVTRACK
                <span style={{ width: 5, height: 5, borderRadius: "50%", background: "var(--red-core)", boxShadow: "0 0 8px var(--red-bright)" }} />
              </span>
            </button>

            <span style={{ width: 1, height: 18, background: "#242424", flexShrink: 0 }} aria-hidden="true" />
          </>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
          <h1 style={{
            fontSize: 16, fontWeight: 700, color: "#ffffff", margin: 0,
            whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis",
          }}>
            {title}
          </h1>
          <span className="topbar-clock">
            {dayStr} · {timeStr}
          </span>
        </div>
      </div>

      {/* Right: streak, borderless Timer nav, avatar + logout */}
      <div style={{ display: "flex", alignItems: "center", gap: 14, flexShrink: 0 }}>
        <span className="topbar-meta-pill" style={{ color: streak > 0 ? "var(--red-bright)" : "#737373" }}>
          <Flame size={12} /> {streak}d
        </span>

        {onToggleTheme && (
          <div ref={warnRef} style={{ position: "relative" }}>
            <button
              onClick={handleThemeClick}
              title={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              aria-label={theme === "light" ? "Switch to Dark Mode" : "Switch to Light Mode"}
              aria-expanded={warnOpen}
              className="topbar-action-btn"
              style={{ padding: 5, display: "flex", alignItems: "center" }}
            >
              {theme === "light" ? <Moon size={14} /> : <Sun size={14} />}
            </button>

            {warnOpen && (
              <div className="theme-warn-popover" role="dialog" aria-label="Light mode warning">
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "#ffffff", lineHeight: 1.4, marginBottom: 10 }}>
                  Your eyes are about to file a complaint.
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => setWarnOpen(false)}
                    style={{
                      flex: 1, padding: "6px 8px", borderRadius: 8, cursor: "pointer",
                      background: "#262626", border: "1px solid #3f3f3f", color: "#e5e5e5",
                      fontSize: 11.5, fontWeight: 600, fontFamily: "inherit",
                    }}
                  >
                    No thanks
                  </button>
                  <button
                    onClick={() => { setWarnOpen(false); onToggleTheme?.(); }}
                    style={{
                      flex: 1, padding: "6px 8px", borderRadius: 8, cursor: "pointer",
                      background: "var(--red-deep)", border: "1px solid var(--red-crimson)", color: "var(--red-rose)",
                      fontSize: 11.5, fontWeight: 700, fontFamily: "inherit",
                    }}
                  >
                    Do it
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {view !== "timer" && (
          <button
            onClick={() => setView("timer")}
            className="topbar-action-btn"
          >
            <Clock size={13} /> Timer
          </button>
        )}

        {user && (
          <div style={{ display: "flex", alignItems: "center", gap: 10, paddingLeft: 10, borderLeft: "1px solid #242424" }}>
            {user.isLocal && (
              <span
                className="topbar-meta-pill"
                title="Data is stored locally in this browser"
                style={{ color: "#a3a3a3", padding: "3px 8px", fontSize: 10 }}
              >
                <HardDrive size={11} /> Local
              </span>
            )}
            {user.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName}
                style={{
                  width: 30, height: 30, borderRadius: "50%",
                  border: "1.5px solid var(--red-oxblood)",
                  boxShadow: "0 0 12px rgba(220, 38, 38, 0.25)",
                }}
              />
            ) : (
              <div style={{
                width: 30, height: 30, borderRadius: "50%",
                background: "var(--red-deep)",
                border: "1px solid var(--red-oxblood)",
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, color: "var(--red-rose)", fontWeight: 700,
              }}>
                {user.displayName?.[0] || "U"}
              </div>
            )}
            <button
              onClick={logout}
              title="Sign out"
              style={{
                background: "transparent", border: "none", cursor: "pointer",
                color: "#737373", padding: 4, borderRadius: 6,
                display: "flex", alignItems: "center",
                transition: "color 0.15s",
              }}
              onMouseEnter={(e) => e.currentTarget.style.color = "var(--red-soft)"}
              onMouseLeave={(e) => e.currentTarget.style.color = "#737373"}
            >
              <LogOut size={14} />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
