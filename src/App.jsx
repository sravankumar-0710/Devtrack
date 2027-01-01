import { useState, useEffect, useMemo, useCallback, lazy, Suspense } from "react";

// Firebase & hooks
import { useAuth }            from "./hooks/useAuth";
import { useFirebaseData }    from "./hooks/useFirebaseData";
import { useConsistencyData } from "./hooks/useConsistencyData";
import { useMissionEngine }   from "./hooks/useMissionEngine";
import { useActivityGoalNotifications } from "./hooks/useActivityGoalNotifications";

// Data & utils
import { calcStreak, today } from "./utils/helpers";
import { PROJECT_COLORS, SLUG_TO_VIEW, VIEW_SLUGS } from "./data/constants";
import { PLAN_365, todayDayNum } from "./data/curriculum365";

// Shell components
import Dock              from "./components/Dock";
import { Sidebar }       from "./components/Sidebar";
import { Header }        from "./components/Header";
import { Notification }  from "./components/Notification";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Eager views (initial load / most frequent)
import { LoginView }     from "./views/LoginView";
import { Dashboard }     from "./views/Dashboard";
import { TimerView }     from "./views/TimerView";
import { DailyPlanView } from "./views/DailyPlanView";

// Lazy-loaded secondary views (faster mobile initial load)
const InsightsView       = lazy(() => import("./views/InsightsView").then((m) => ({ default: m.InsightsView })));
const LibraryView        = lazy(() => import("./views/LibraryView").then((m) => ({ default: m.LibraryView })));
const SettingsView       = lazy(() => import("./views/SettingsView").then((m) => ({ default: m.SettingsView })));
const AllDaysView        = lazy(() => import("./views/AllDaysView").then((m) => ({ default: m.AllDaysView })));
const RoadmapView        = lazy(() => import("./views/RoadmapView").then((m) => ({ default: m.RoadmapView })));
const CertificationsView = lazy(() => import("./views/CertificationsView").then((m) => ({ default: m.CertificationsView })));
const NotesView          = lazy(() => import("./views/NotesView").then((m) => ({ default: m.NotesView })));
const PlacementView      = lazy(() => import("./views/PlacementView").then((m) => ({ default: m.PlacementView })));
const ProjectsView       = lazy(() => import("./views/ProjectsView").then((m) => ({ default: m.ProjectsView })));

const VIEW_MAP = {
  dashboard:      Dashboard,
  today:          DailyPlanView,
  timer:          TimerView,
  insights:       InsightsView,
  settings:       SettingsView,
  allDays:        AllDaysView,
  roadmap:        RoadmapView,
  projects:       ProjectsView,
  certifications: CertificationsView,
  placement:      PlacementView,
  library:        LibraryView,
  notes:          NotesView,
};

function readInitialTab(hash = window.location.hash) {
  const raw = (hash || "").replace(/^#\/?/, "").trim().toLowerCase();
  if (raw === "statistics") return "statistics";
  if (raw === "syllabus-resources" || raw === "syllabusresources") return "syllabus";
  return undefined;
}

function readViewFromHash() {
  const raw = (window.location.hash || "").replace(/^#\/?/, "").trim().toLowerCase();
  if (!raw) return "dashboard";
  return SLUG_TO_VIEW[raw] || "dashboard";
}

const MONO_SHADES = ["#f4f4f4", "#d4d4d4", "#bdbdbd", "#a3a3a3", "#8c8c8c", "#737373"];

function monoShadeForIndex(idx) {
  return MONO_SHADES[idx % MONO_SHADES.length];
}

function readNavMode() {
  try {
    return localStorage.getItem("devtrack_nav_mode") === "sidebar" ? "sidebar" : "dock";
  } catch {
    return "dock";
  }
}

function readSidebarCollapsed() {
  try {
    return localStorage.getItem("devtrack_sidebar_collapsed") === "true";
  } catch {
    return false;
  }
}

function readDockPinned() {
  try {
    return localStorage.getItem("devtrack_dock_pinned") === "true";
  } catch {
    return false;
  }
}

function readSidebarPinned() {
  try {
    return localStorage.getItem("devtrack_sidebar_pinned") === "true";
  } catch {
    return false;
  }
}

function readTheme() {
  try {
    return localStorage.getItem("devtrack_theme") === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

function deterministicColor(str = "") {
  let hash = 0;
  for (let i = 0; i < str.length; i++) hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  return PROJECT_COLORS[hash % PROJECT_COLORS.length];
}

function ViewFallback() {
  return (
    <div style={{
      minHeight: 280, display: "flex", alignItems: "center", justifyContent: "center",
      color: "#727272", fontSize: 12, fontFamily: "var(--font-mono)",
    }}>
      Loading view...
    </div>
  );
}

export default function App() {
  const [view, setViewState] = useState(readViewFromHash);
  const [notification, setNotification] = useState(null);
  const [navMode, setNavModeState] = useState(readNavMode);
  const [dockPinned, setDockPinnedState] = useState(readDockPinned);
  const [sidebarPinned, setSidebarPinnedState] = useState(readSidebarPinned);
  const [theme, setThemeState] = useState(readTheme);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(readSidebarCollapsed);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const setTheme = useCallback((next) => {
    setThemeState((prev) => {
      const resolved = typeof next === "function" ? next(prev) : (next === "light" ? "light" : "dark");
      document.documentElement.dataset.theme = resolved;
      try { localStorage.setItem("devtrack_theme", resolved); } catch { /* ignore */ }
      return resolved;
    });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === "light" ? "dark" : "light"));
  }, [setTheme]);

  const setSidebarPinned = useCallback((val) => {
    setSidebarPinnedState((prev) => {
      const next = typeof val === "function" ? val(prev) : !!val;
      try { localStorage.setItem("devtrack_sidebar_pinned", String(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const setDockPinned = useCallback((val) => {
    setDockPinnedState((prev) => {
      const next = typeof val === "function" ? val(prev) : !!val;
      try { localStorage.setItem("devtrack_dock_pinned", String(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const setNavMode = useCallback((mode) => {
    const next = mode === "sidebar" ? "sidebar" : "dock";
    setNavModeState(next);
    setSidebarOpen(false);
    try { localStorage.setItem("devtrack_nav_mode", next); } catch { /* ignore */ }
  }, []);

  const toggleSidebarCollapse = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem("devtrack_sidebar_collapsed", String(next)); } catch { /* ignore */ }
      return next;
    });
  }, []);

  // ── Notification helper ─────────────────────────────────────────────────────
  const showNotif = useCallback((msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), type === "error" ? 4200 : 2800);
  }, []);

  const handleFirebaseError = useCallback((msg) => {
    showNotif(msg, "error");
  }, [showNotif]);

  // ── Hash Routing ────────────────────────────────────────────────────────────
  const [initialSubTab, setInitialSubTab] = useState(() => readInitialTab());

  const setView = useCallback((nextView) => {
    const rawKey = String(nextView || "").toLowerCase();
    const mappedTab = rawKey === "statistics" ? "statistics" : (rawKey === "syllabusresources" || rawKey === "syllabus-resources") ? "syllabus" : undefined;
    setInitialSubTab(mappedTab);
    const resolved = VIEW_MAP[nextView] ? nextView : SLUG_TO_VIEW[rawKey] || "dashboard";
    const slug = VIEW_SLUGS[resolved] || "dashboard";
    if (window.location.hash !== `#${slug}`) {
      window.location.hash = `#${slug}`;
    }
    setViewState(resolved);
  }, []);

  useEffect(() => {
    const onHashChange = () => {
      setInitialSubTab(readInitialTab());
      setViewState(readViewFromHash());
    };
    window.addEventListener("hashchange", onHashChange);
    if (!window.location.hash) {
      window.history.replaceState(null, "", `#${VIEW_SLUGS[view] || "dashboard"}`);
    }
    return () => window.removeEventListener("hashchange", onHashChange);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ── Auth ────────────────────────────────────────────────────────────────────
  const {
    user, planStartDate, updatePlanStartDate, loading: authLoading, error: authError, notice: authNotice,
    clearMessages, signIn, signUpWithEmail, signInWithEmail, resetPassword, signInLocal, logout,
  } = useAuth();

  // ── Core Firebase data (keyed writes + error callback) ──────────────────────
  const {
    entries, categories, projects: legacyProjects, goals, activityGoals, synced,
    addEntry, deleteEntry,
    addCategory, deleteCategory,
    deleteProject: deleteLegacyProject,
    updateGoals,
    addActivityGoal, updateActivityGoal, deleteActivityGoal,
    onRestore,
  } = useFirebaseData(user?.uid, handleFirebaseError);

  // ── Consistency data (keyed writes + error callback) ────────────────────────
  const {
    certifications, notes, resources, roadmapItems, placementItems,
    devProjects, linkCards,
    mission, synced: consistencySynced,
    addItem, updateItem, deleteItem, saveMission,
  } = useConsistencyData(user?.uid, handleFirebaseError);

  // ── Unified 365-day curriculum & readiness engine ───────────────────────────
  const engine = useMissionEngine(user?.uid, handleFirebaseError);

  // Strip any legacy rainbow colors stored on categories & projects visually
  const monoCategories = useMemo(
    () => (categories || []).map((c, idx) => ({ ...c, color: monoShadeForIndex(idx) })),
    [categories]
  );

  // ── Unified Projects (single source of truth, monochrome colors) ────────────
  const unifiedProjects = useMemo(() => {
    const devIds = new Set(devProjects.map((p) => p.id));
    const normalizedDev = devProjects.map((p, idx) => {
      const displayName = p.project || p.name || "Untitled Project";
      return {
        ...p,
        name: displayName,
        project: displayName,
        color: monoShadeForIndex(idx),
      };
    });
    const migratedLegacy = (legacyProjects || [])
      .filter((p) => !devIds.has(p.id))
      .map((p, idx) => ({
        id: p.id,
        name: p.name || p.project || "Untitled Project",
        project: p.name || p.project || "Untitled Project",
        color: monoShadeForIndex(normalizedDev.length + idx),
        status: p.status || "In Progress",
        difficulty: p.difficulty || "Intermediate",
        techStack: p.techStack || "",
        startDate: p.startDate || "",
        endDate: p.endDate || "",
        github: p.github || "",
        progress: Number(p.progress) || 0,
        notes: p.notes || "",
        miniGoals: Array.isArray(p.miniGoals) ? p.miniGoals : [],
        _legacy: true,
      }));
    return [...normalizedDev, ...migratedLegacy];
  }, [devProjects, legacyProjects]);

  const addProject = (p) => {
    const displayName = (p.project || p.name || "Untitled Project").trim();
    addItem("devProjects", {
      project: displayName,
      name: displayName,
      color: p.color || deterministicColor(displayName),
      status: p.status || "In Progress",
      difficulty: p.difficulty || "Intermediate",
      techStack: p.techStack || "",
      startDate: p.startDate || "",
      endDate: p.endDate || "",
      github: p.github || "",
      progress: Number(p.progress) || 0,
      notes: p.notes || "",
      miniGoals: Array.isArray(p.miniGoals) ? p.miniGoals : [],
    });
  };

  const updateUnifiedProject = (id, patch) => {
    const existingDev = devProjects.find((p) => p.id === id);
    if (existingDev) {
      const displayName = patch.project ?? patch.name ?? existingDev.project ?? existingDev.name;
      updateItem("devProjects", id, { ...patch, project: displayName, name: displayName });
      return;
    }
    const legacy = unifiedProjects.find((p) => p.id === id);
    if (legacy) {
      const rest = { ...legacy };
      delete rest._legacy;
      const displayName = patch.project ?? patch.name ?? rest.project;
      addItem("devProjects", { ...rest, ...patch, project: displayName, name: displayName });
      deleteLegacyProject(id);
    }
  };

  const deleteProject = (id) => {
    if (devProjects.some((p) => p.id === id)) {
      deleteItem("devProjects", id);
    } else {
      deleteLegacyProject(id);
    }
  };

  useActivityGoalNotifications(activityGoals, entries, monoCategories);

  // Wrapped mutations with toast feedback
  const handleAddEntry = (entry) => { addEntry(entry); showNotif("Session saved!"); };
  const handleDelete   = (id)    => { deleteEntry(id); showNotif("Entry deleted", "info"); };
  const handleGoals    = (g)     => { updateGoals(g); showNotif("Goals updated!"); };
  const handleRestore  = (b)     => { onRestore(b); showNotif("Backup restored!"); };

  // Computed stats
  const todayStr     = today();
  const todaySeconds = entries.filter((e) => e.date === todayStr).reduce((a, b) => a + b.duration, 0);
  const weekCutoff   = new Date(); weekCutoff.setDate(weekCutoff.getDate() - 6);
  const weekSeconds  = entries.filter((e) => new Date(e.date) >= weekCutoff).reduce((a, b) => a + b.duration, 0);
  const streak       = calcStreak(entries);

  if (authLoading) {
    return (
      <div style={{
        minHeight: "100vh", background: "#0a0a0a",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'DM Mono', monospace", color: "#535353", fontSize: 13,
      }}>
        Loading DevTrack...
      </div>
    );
  }

  if (!user) {
    return (
      <ErrorBoundary fullScreen>
        <LoginView
          signIn={signIn}
          signUpWithEmail={signUpWithEmail}
          signInWithEmail={signInWithEmail}
          resetPassword={resetPassword}
          signInLocal={signInLocal}
          loading={authLoading}
          error={authError}
          notice={authNotice}
          clearMessages={clearMessages}
        />
      </ErrorBoundary>
    );
  }

  if (!synced || !consistencySynced) {
    return (
      <div style={{
        minHeight: "100vh", background: "#0a0a0a",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'DM Mono', monospace", color: "#727272", fontSize: 13,
      }}>
        Syncing your data...
      </div>
    );
  }

  const ActiveView = VIEW_MAP[view] || Dashboard;
  const completedMap       = engine.engineState?.completedDays || {};
  const currentPlanDay     = todayDayNum(planStartDate);
  const missedDaysCount    = PLAN_365.filter((d) => d.day < currentPlanDay && !completedMap[d.day]).length;

  const completedDaysCount = PLAN_365.filter((d) => completedMap[d.day]).length;

  const sharedProps = {
    view, setView, planStartDate, updatePlanStartDate,
    initialTab: initialSubTab,
    navMode, setNavMode,
    dockPinned, setDockPinned,
    sidebarPinned, setSidebarPinned,
    theme, setTheme, toggleTheme,
    entries, categories: monoCategories,
    projects: unifiedProjects,
    devProjects: unifiedProjects,
    goals, activityGoals,
    setGoals:            handleGoals,
    addEntry:            handleAddEntry,
    deleteEntry:         handleDelete,
    addCategory,         deleteCategory,
    addProject,          updateProject: updateUnifiedProject, deleteProject,
    addActivityGoal,     updateActivityGoal, deleteActivityGoal,
    onRestore:           handleRestore,
    todaySeconds, weekSeconds, streak,
    showNotif,
    user, logout,
    certifications, notes, resources, roadmapItems, placementItems, linkCards,
    mission, saveMission,
    addItem, updateItem, deleteItem,
    revisionDays:        engine.revisionDays,
    bonusDay:            engine.bonusDay,
    readiness:           engine.readiness,
    progress:            engine.progress,
    addDSA:              engine.addDSA,
    addGithubCommits:    engine.addGithubCommits,
    markDayComplete:     engine.markDayComplete,
    markDayIncomplete:   engine.markDayIncomplete,
    toggleDayComplete:   engine.toggleDayComplete,
    isDayComplete:       engine.isDayComplete,
    toggleTrackComplete: engine.toggleTrackComplete,
    isTrackComplete:     engine.isTrackComplete,
    engineState:         engine.engineState,
  };

  return (
    <ErrorBoundary fullScreen>
      <div className={`app-shell ${navMode === "sidebar" ? "app-shell-sidebar" : "app-shell-dock"}`}>
        <Notification notification={notification} />

        {navMode === "sidebar" && (
          <Sidebar
            view={view}
            setView={setView}
            todaySeconds={todaySeconds}
            dailyGoalSeconds={goals.daily || 0}
            completedDaysCount={completedDaysCount}
            missedDaysCount={missedDaysCount}
            isOpen={sidebarOpen}
            collapsed={sidebarCollapsed}
            pinned={sidebarPinned}
            onTogglePin={() => setSidebarPinned((p) => !p)}
            onToggleCollapse={toggleSidebarCollapse}
            onClose={() => setSidebarOpen(false)}
            onSwitchToDock={() => setNavMode("dock")}
          />
        )}

        <div className="app-main">
          <Header
            view={view}
            setView={setView}
            streak={streak}
            todaySeconds={todaySeconds}
            user={user}
            logout={logout}
            navMode={navMode}
            sidebarPinned={sidebarPinned}
            theme={theme}
            onToggleTheme={toggleTheme}
            onOpenMenu={() => setSidebarOpen(true)}
          />

          <main className={`app-content ${navMode === "dock" && dockPinned ? "app-content-dock-pinned" : ""}`}>
            <ErrorBoundary resetKey={view}>
              <Suspense fallback={<ViewFallback />}>
                <ActiveView {...sharedProps} />
              </Suspense>
            </ErrorBoundary>
          </main>
        </div>

        {navMode === "dock" && (
          <Dock
            view={view}
            setView={setView}
            todaySeconds={todaySeconds}
            dailyGoalSeconds={goals.daily || 0}
            missedDaysCount={missedDaysCount}
            pinned={dockPinned}
            onTogglePin={() => setDockPinned((p) => !p)}
            onSwitchToSidebar={() => setNavMode("sidebar")}
          />
        )}

        <style>{`
          input[type=number]::-webkit-inner-spin-button,
          input[type=number]::-webkit-outer-spin-button { opacity: 1; }
          input, select, textarea { color-scheme: dark; }
        `}</style>
      </div>
    </ErrorBoundary>
  );
}
