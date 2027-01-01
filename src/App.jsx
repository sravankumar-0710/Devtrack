import { useState, useEffect } from "react";

// Firebase
import { useAuth }            from "./hooks/useAuth";
import { useFirebaseData }    from "./hooks/useFirebaseData";
import { useConsistencyData } from "./hooks/useConsistencyData";

// Utils
import { calcStreak, today } from "./utils/helpers";

// Hooks
import { useActivityGoalNotifications } from "./hooks/useActivityGoalNotifications";

// Components
import { Sidebar }      from "./components/Sidebar";
import { Header }       from "./components/Header";
import { Notification } from "./components/Notification";
import { PLAN_365, todayDayNum } from "./data/curriculum365";

// Views
import { LoginView }    from "./views/LoginView";
import { Dashboard }    from "./views/Dashboard";
import { TimerView }    from "./views/TimerView";
import { ReportsView }  from "./views/ReportsView";
import { SettingsView } from "./views/SettingsView";

// Project Consistency views
import { RoadmapView }        from "./views/RoadmapView";
import { CertificationsView } from "./views/CertificationsView";
import { NotesView }          from "./views/NotesView";
import { ResourcesView }      from "./views/ResourcesView";
import { PlacementView }      from "./views/PlacementView";
import { ProjectsView }       from "./views/ProjectsView";
import { StatisticsView }     from "./views/StatisticsView";
import { DailyMissionView }   from "./views/DailyMissionView";
import { DailyPlanView } from "./views/DailyPlanView";
import { AllDaysView } from "./views/AllDaysView";
import { SyllabusResourcesView } from "./views/SyllabusResourcesView";
import { useMissionEngine } from "./hooks/useMissionEngine";

const VIEW_MAP = {

  dashboard: Dashboard,
  timer:     TimerView,
  reports:   ReportsView,
  settings:  SettingsView,
  // Project Consistency
  dailyPlan:      DailyPlanView,
  allDays:        AllDaysView,
  syllabusResources: SyllabusResourcesView,
  dailyMission:   DailyMissionView,
  roadmap:        RoadmapView,
  projects:       ProjectsView,
  certifications: CertificationsView,
  resources:      ResourcesView,
  notes:          NotesView,
  statistics:     StatisticsView,
  placement:      PlacementView,
};

export default function App() {
  const [view,             setView]             = useState("dashboard");
  const [notification,     setNotification]     = useState(null);
  const [sidebarOpen,      setSidebarOpen]      = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem("devtrack_sidebar_collapsed") === "1"; } catch { return false; }
  });

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      try { localStorage.setItem("devtrack_sidebar_collapsed", next ? "1" : "0"); } catch {}
      return next;
    });
  };

  // ── Auth ────────────────────────────────────────────────────────────────────
  const { user, loading: authLoading, signIn, logout } = useAuth();

  // ── Firebase data — only active when user is signed in ─────────────────────
  const {
    entries, categories, projects, goals, activityGoals, synced,
    addEntry, deleteEntry,
    addCategory, deleteCategory,
    addProject, deleteProject,
    updateGoals,
    addActivityGoal, updateActivityGoal, deleteActivityGoal,
    onRestore,
  } = useFirebaseData(user?.uid);

  // ── Project Consistency data (Goals, Roadmap, Certifications, Habits, etc) ──
  const {
    lifeGoals, habits, certifications, notes, resources, roadmapItems, placementItems,
    devProjects, studySessions, dailyTasks, weeklyReviews,linkCards,
    mission, synced: consistencySynced,
    addItem, updateItem, deleteItem, saveMission,
  } = useConsistencyData(user?.uid);
  const engine = useMissionEngine(user?.uid);
  // ── Activity goal notifications ─────────────────────────────────────────────
  useActivityGoalNotifications(activityGoals, entries, categories);

  // ── Notification helper ─────────────────────────────────────────────────────
  const showNotif = (msg, type = "success") => {
    setNotification({ msg, type });
    setTimeout(() => setNotification(null), 2800);
  };

  // Wrap mutations to show notifications
  const handleAddEntry = (entry) => { addEntry(entry);   showNotif("Session recorded!"); };
  const handleDelete   = (id)    => { deleteEntry(id);   showNotif("Entry deleted", "info"); };
  const handleGoals    = (g)     => { updateGoals(g);    showNotif("Goals saved!"); };
  const handleRestore  = (b)     => { onRestore(b);      showNotif(`Restored ${b.entries?.length || 0} sessions!`); };

  // ── Derived values ──────────────────────────────────────────────────────────
  const todaySeconds = entries
    .filter((e) => e.date === today())
    .reduce((a, b) => a + b.duration, 0);

  const weekSeconds = entries
    .filter((e) => {
      const d = new Date(); d.setDate(d.getDate() - 6);
      return e.date >= d.toISOString().slice(0, 10);
    })
    .reduce((a, b) => a + b.duration, 0);

  const streak = calcStreak(entries);

  // ── Loading states ──────────────────────────────────────────────────────────
  if (authLoading) {
    return (
      <div style={{
        minHeight: "100vh", background: "#0A0A0F",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'DM Mono', monospace", color: "#64748B", fontSize: 13,
      }}>
        Loading...
      </div>
    );
  }

  // ── Not signed in → show login ──────────────────────────────────────────────
  if (!user) {
    return <LoginView signIn={signIn} loading={authLoading} />;
  }

  // ── Signed in but data not yet synced ───────────────────────────────────────
  if (!synced || !consistencySynced) {
    return (
      <div style={{
        minHeight: "100vh", background: "#0A0A0F",
        display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: "'DM Mono', monospace", color: "#64748B", fontSize: 13,
      }}>
        Syncing your data...
      </div>
    );
  }

  // ── Main app ────────────────────────────────────────────────────────────────
  const ActiveView = VIEW_MAP[view] || Dashboard;

  const completedMap       = engine.engineState?.completedDays || {};
  const completedDaysCount = Object.keys(completedMap).length;
  const currentPlanDay     = todayDayNum();
  const missedDaysCount    = PLAN_365.filter((d) => d.day < currentPlanDay && !completedMap[d.day]).length;

  const sharedProps = {
    view, setView,
    entries, categories, projects, goals, activityGoals,
    setGoals:            handleGoals,
    addEntry:            handleAddEntry,
    deleteEntry:         handleDelete,
    addCategory,         deleteCategory,
    addProject,          deleteProject,
    addActivityGoal,     updateActivityGoal, deleteActivityGoal,
    onRestore:           handleRestore,
    todaySeconds, weekSeconds, streak,
    showNotif,
    user, logout,
    // Project Consistency
    
    lifeGoals, habits, certifications, notes, resources, roadmapItems, placementItems,
    devProjects, studySessions, dailyTasks, weeklyReviews,linkCards,
    mission, saveMission,
    addItem, updateItem, deleteItem,
        // Mission Engine (365-day plan)
    todayTopics:      engine.todayTopics,
    revisionTopics:   engine.revisionTopics,
    bonus:            engine.bonus,
    readiness:        engine.readiness,
    progress:         engine.progress,
    markComplete:     engine.markComplete,
    markIncomplete:   engine.markIncomplete,
    isTopicComplete:  engine.isTopicComplete,
    toggleTopicComplete: engine.toggleTopicComplete,
    addDSA:           engine.addDSA,
    addGithubCommits: engine.addGithubCommits,
    markDayComplete:   engine.markDayComplete,
    markDayIncomplete: engine.markDayIncomplete,
    toggleDayComplete: engine.toggleDayComplete,
    isDayComplete:     engine.isDayComplete,
    toggleTrackComplete: engine.toggleTrackComplete,
    isTrackComplete:     engine.isTrackComplete,
    engineState:       engine.engineState,
  };

  return (
    <div className="app-shell">
      <Notification notification={notification} />

      <Sidebar
        view={view}
        setView={setView}
        todaySeconds={todaySeconds}
        dailyGoalSeconds={goals.daily || 0}
        completedDaysCount={completedDaysCount}
        missedDaysCount={missedDaysCount}
        isOpen={sidebarOpen}
        collapsed={sidebarCollapsed}
        onToggleCollapse={toggleSidebarCollapse}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="app-main">
        <Header
          view={view}
          setView={setView}
          streak={streak}
          todaySeconds={todaySeconds}
          user={user}
          logout={logout}
          onOpenMenu={() => setSidebarOpen(true)}
        />

        <main className="app-content">
          <ActiveView {...sharedProps} />
        </main>
      </div>

      <style>{`
        input[type=number]::-webkit-inner-spin-button,
        input[type=number]::-webkit-outer-spin-button { opacity: 1; }
        input, select, textarea { color-scheme: dark; }
      `}</style>
    </div>
  );
}