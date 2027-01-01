import { useState, useMemo } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Clock, Calendar, Flame, Zap, Trash2, Compass, Pencil, Check,
  BookOpen, Code2, Brain, Wrench, CalendarDays, CheckCircle2, Circle,
  Trophy, ClipboardList, Search, X, Award, Target, ExternalLink,
  Play, ArrowRight,
} from "lucide-react";
import { Card }             from "../components/Card";
import { ActivityGoalCard } from "../components/ActivityGoalCard";
import {
  fmtDuration, fmtH, today,
  buildDailyChartData, buildCategoryData, buildMonthlyTrendData, buildMonthDailyData,
} from "../utils/helpers";
import {
  getTodayPlan, yearProgress, todayDayNum, PLAN_365, dateForDay, joinField, stageLabel, DSA_YEAR_TARGET,
  PLANNED_CERTIFICATIONS, activeCertifications, nextCertification as nextSyllabusCertification, certStatus,
} from "../data/curriculum365";
import { classifyDsaTopic } from "../data/dsaTopicGuide";

const DIFFICULTY_COLORS = { Easy: "#6EE7B7", Medium: "#FCD34D", Hard: "#FCA5A5", Mixed: "#C4B5FD" };

// Map the 4 legacy track keys (kept for Firebase-state backward-compat) onto
// the real syllabus fields.
const TRACK_FIELD = { t1: "learn", t2: "practice", t3: "dsaTopic", t4: "project" };
function trackContent(plan, key) {
  if (!plan) return "";
  return joinField(plan[TRACK_FIELD[key]]);
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

export function Dashboard({
  setView,
  entries, categories, projects, goals, activityGoals, todaySeconds, weekSeconds, streak, deleteEntry,
  lifeGoals = [], roadmapItems = [], certifications = [],
  mission, saveMission,
  markDayComplete, isDayComplete, toggleTrackComplete, isTrackComplete,
  engineState = {}, readiness = null, progress = null,
}) {
  const dailyData      = buildDailyChartData(entries);
  const catData        = buildCategoryData(entries, categories);
  const weekTrend      = buildMonthlyTrendData(entries);
  const monthDailyData = buildMonthDailyData(entries);

  // Project time totals
  const projData = projects.map((p) => ({
    ...p,
    seconds: entries.filter((e) => e.project === p.id).reduce((a, b) => a + b.duration, 0),
  })).filter((p) => p.seconds > 0).sort((a, b) => b.seconds - a.seconds);

  const recentEntries = [...entries]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  const sessionsToday = entries.filter((e) => e.date === today()).length;

  // Derived consistency stats
  const completedMap  = engineState.completedDays || {};
  const completedDays = Object.keys(completedMap).length;
  const todayNum      = todayDayNum();
  const missedDays    = PLAN_365.filter((d) => d.day < todayNum && !completedMap[d.day]);
  const missedCount   = missedDays.length;
  const dsaSolved     = Object.values(engineState.dsaSolved || {}).reduce((a, b) => a + b, 0);
  const githubCommits = Object.values(engineState.githubCommits || {}).reduce((a, b) => a + b, 0);

  // Daily & weekly goal percentages
  const dailyPct  = goals.daily  ? Math.min(100, Math.round((todaySeconds / goals.daily) * 100)) : 0;
  const weeklyPct = goals.weekly ? Math.min(100, Math.round((weekSeconds / goals.weekly) * 100)) : 0;
  const planPct   = Math.round((completedDays / 365) * 100);

  // Derived Project Consistency values
  const currentCourse = roadmapItems.find((r) => r.status === "In Progress") || roadmapItems[0];
  const nextCertification = certifications.find((c) => c.status !== "Completed");
  const nextMilestone = [...lifeGoals]
    .filter((g) => g.status !== "Completed" && g.deadline)
    .sort((a, b) => new Date(a.deadline) - new Date(b.deadline))[0]
    || lifeGoals.find((g) => g.status !== "Completed");
  const currentProjectTracked = [...projects]
    .map((p) => ({ ...p, seconds: entries.filter((e) => e.project === p.id).reduce((a, b) => a + b.duration, 0) }))
    .sort((a, b) => b.seconds - a.seconds)[0];

  // Custom chart tooltips
  const DurationTooltip = ({ active, payload, label }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: "#1E293B", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 12px", fontSize: 12, fontFamily: "inherit" }}>
        <div style={{ color: "#94A3B8", marginBottom: 4 }}>{label}</div>
        <div style={{ color: "#6EE7B7", fontWeight: 700 }}>{fmtDuration(payload[0].payload.seconds)}</div>
      </div>
    );
  };

  const CatTooltip = ({ active, payload }) => {
    if (!active || !payload?.length) return null;
    return (
      <div style={{ background: "#1E293B", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 12px", fontSize: 12, fontFamily: "inherit" }}>
        <div style={{ color: "#94A3B8", marginBottom: 4 }}>{payload[0].name}</div>
        <div style={{ color: payload[0].payload.color, fontWeight: 700 }}>{fmtDuration(payload[0].payload.seconds)}</div>
      </div>
    );
  };

  // Activity goals scheduled for today
  const todayDay = new Date().getDay();
  const todayStr = today();
  const todayGoals = (activityGoals || []).filter(
    (g) => g.enabled && (g.days || [0, 1, 2, 3, 4, 5, 6]).includes(todayDay)
  );

  return (
    <div className="dash-container">
      {/* ── 1. HERO BANNER ──────────────────────────────────────────────────── */}
      <HeroBanner
        mission={mission}
        saveMission={saveMission}
        todaySeconds={todaySeconds}
        dailyGoalSeconds={goals.daily || 0}
        dailyPct={dailyPct}
        weeklyTargetSeconds={goals.weekly || 0}
        weekSeconds={weekSeconds}
        weeklyPct={weeklyPct}
        currentCourse={currentCourse}
        currentProject={currentProjectTracked}
        nextCertification={nextCertification}
        nextMilestone={nextMilestone}
        sessionsToday={sessionsToday}
        setView={setView}
      />

      {/* ── 2. FOUR KPI STAT CARDS ──────────────────────────────────────────── */}
      <div className="dash-kpi-grid">
        <KpiCard
          icon={Clock}
          color="#6EE7B7"
          badge={`${dailyPct}%`}
          value={fmtDuration(todaySeconds)}
          label="TODAY"
          sub={goals.daily ? `Goal ${fmtH(goals.daily)}` : "No daily goal"}
          pct={dailyPct}
        />
        <KpiCard
          icon={Calendar}
          color="#93C5FD"
          badge={`${weeklyPct}%`}
          value={fmtDuration(weekSeconds)}
          label="THIS WEEK"
          sub={goals.weekly ? `Goal ${fmtH(goals.weekly)}` : "No weekly goal"}
          pct={weeklyPct}
        />
        <KpiCard
          icon={Flame}
          color="#FCD34D"
          badge={`${sessionsToday} today`}
          value={`${streak}d`}
          label="STREAK"
          sub={streak > 0 ? "Consecutive days active" : "Log a session to start"}
          pct={streak > 0 ? Math.min(100, streak * 10) : 0}
        />
        <KpiCard
          icon={Zap}
          color="#C4B5FD"
          badge={missedCount > 0 ? `${missedCount} missed` : "On track"}
          badgeColor={missedCount > 0 ? "#FCA5A5" : "#6EE7B7"}
          value={`${completedDays}`}
          label="DAYS DONE"
          sub={`${completedDays} of 365 completed`}
          pct={planPct}
        />
      </div>

      {/* ── 3. MAIN WORKSPACE GRID (LEFT: PLAN + CLIPBOARD, RIGHT: CHARTS) ─── */}
      <div className="dash-main-grid">
        {/* Left Column */}
        <div className="dash-col-stack">
          <DailyPlanStrip
            markDayComplete={markDayComplete}
            isDayComplete={isDayComplete}
            toggleTrackComplete={toggleTrackComplete}
            isTrackComplete={isTrackComplete}
          />
          <TaskClipboard
            isTrackComplete={isTrackComplete}
            toggleTrackComplete={toggleTrackComplete}
          />
        </div>

        {/* Right Column */}
        <div className="dash-col-stack">
          <Card>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
              <SectionLabel style={{ marginBottom: 0 }}>THIS WEEK</SectionLabel>
              {setView && (
                <button onClick={() => setView("reports")} className="dash-inline-link">
                  Reports <ArrowRight size={11} />
                </button>
              )}
            </div>
            <ResponsiveContainer width="100%" height={190}>
              <BarChart data={dailyData} barSize={24}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                <XAxis dataKey="day" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: "#64748B", fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                  width={34}
                  tickFormatter={(v) => (v < 1 ? `${Math.round(v * 60)}m` : `${v}h`)}
                />
                <Tooltip content={<DurationTooltip />} />
                <Bar dataKey="hours" fill="#6EE7B7" radius={[4, 4, 0, 0]} fillOpacity={0.85} />
              </BarChart>
            </ResponsiveContainer>
          </Card>

          <WeeklyConsistencyCard engineState={engineState} setView={setView} />

          <Card>
            <SectionLabel>BY CATEGORY</SectionLabel>
            <ResponsiveContainer width="100%" height={180}>
              <PieChart>
                <Pie data={catData} dataKey="value" cx="50%" cy="50%" innerRadius={46} outerRadius={72} paddingAngle={3}>
                  {catData.map((entry) => <Cell key={entry.name} fill={entry.color} fillOpacity={0.85} />)}
                </Pie>
                <Tooltip content={<CatTooltip />} />
              </PieChart>
            </ResponsiveContainer>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 12px", marginTop: 6 }}>
              {catData.slice(0, 6).map((c) => (
                <span key={c.name} style={{ fontSize: 10, color: "#94A3B8", display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ width: 6, height: 6, borderRadius: "50%", background: c.color, display: "inline-block" }} />
                  {c.name}
                </span>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* ── 4. SECONDARY 2-COL GRID (CONSISTENCY + CERTS | PROJECTS + LOGS) ── */}
      <div className="dash-two-col">
        <div className="dash-col-stack">
          <ConsistencyMetricsCard
            completedDays={completedDays}
            missedDays={missedDays}
            missedCount={missedCount}
            dsaSolved={dsaSolved}
            githubCommits={githubCommits}
            readiness={readiness}
            progress={progress}
          />
          <CertificationRoadmapCard />
        </div>

        <div className="dash-col-stack">
          {todayGoals.length > 0 && (() => {
            const doneCount = todayGoals.filter((g) => {
              const done = entries.filter((e) => e.date === todayStr && e.categoryId === g.categoryId).reduce((a, b) => a + b.duration, 0);
              return done >= g.targetSeconds;
            }).length;
            const allDone = doneCount === todayGoals.length;
            return (
              <Card>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
                  <SectionLabel style={{ marginBottom: 0 }}>TODAY'S ACTIVITY GOALS</SectionLabel>
                  <span style={{ fontSize: 11, fontWeight: 700, color: allDone ? "#6EE7B7" : "#FCA5A5" }}>
                    {doneCount} / {todayGoals.length} complete
                  </span>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {todayGoals.map((goal) => {
                    const cat = categories.find((c) => c.id === goal.categoryId);
                    const doneSecs = entries.filter((e) => e.date === todayStr && e.categoryId === goal.categoryId).reduce((a, b) => a + b.duration, 0);
                    return <ActivityGoalCard key={goal.id} goal={goal} category={cat} doneSecs={doneSecs} />;
                  })}
                </div>
              </Card>
            );
          })()}

          <Card>
            <SectionLabel>PROJECTS</SectionLabel>
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {projData.length === 0 && (
                <span style={{ fontSize: 12, color: "#475569" }}>No project time logged yet</span>
              )}
              {projData.map((p) => (
                <div key={p.id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "6px 8px", borderRadius: 8, background: "rgba(255,255,255,0.02)" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <div style={{ width: 8, height: 8, borderRadius: "50%", background: p.color }} />
                    <span style={{ fontSize: 12, color: "#CBD5E1" }}>{p.name}</span>
                  </div>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>{fmtDuration(p.seconds)}</span>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <SectionLabel>RECENT SESSIONS</SectionLabel>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {recentEntries.length === 0 && (
                <span style={{ fontSize: 12, color: "#475569" }}>No sessions yet — start tracking!</span>
              )}
              {recentEntries.map((e) => (
                <SessionRow key={e.id} e={e} categories={categories} projects={projects} deleteEntry={deleteEntry} />
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* ── 5. BOTTOM ANALYTICS ROW ─────────────────────────────────────────── */}
      <div className="dash-two-col">
        <Card>
          <SectionLabel>30-DAY TREND</SectionLabel>
          <ResponsiveContainer width="100%" height={170}>
            <AreaChart data={monthDailyData}>
              <defs>
                <linearGradient id="monthGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#C4B5FD" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#C4B5FD" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="label" tick={{ fill: "#64748B", fontSize: 9 }} axisLine={false} tickLine={false} interval={4} />
              <YAxis
                tick={{ fill: "#64748B", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={34}
                tickFormatter={(v) => (v < 1 ? `${Math.round(v * 60)}m` : `${v}h`)}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div style={{ background: "#1E293B", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 12px", fontSize: 12, fontFamily: "inherit" }}>
                      <div style={{ color: "#94A3B8", marginBottom: 4 }}>{label}</div>
                      <div style={{ color: "#C4B5FD", fontWeight: 700 }}>{fmtDuration(payload[0].payload.seconds)}</div>
                    </div>
                  );
                }}
              />
              <Area type="monotone" dataKey="hours" stroke="#C4B5FD" fill="url(#monthGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>

        <Card>
          <SectionLabel>4-WEEK TREND</SectionLabel>
          <ResponsiveContainer width="100%" height={170}>
            <AreaChart data={weekTrend}>
              <defs>
                <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%"  stopColor="#93C5FD" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#93C5FD" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="week" tick={{ fill: "#64748B", fontSize: 10 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fill: "#64748B", fontSize: 10 }}
                axisLine={false}
                tickLine={false}
                width={34}
                tickFormatter={(v) => (v < 1 ? `${Math.round(v * 60)}m` : `${v}h`)}
              />
              <Tooltip
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div style={{ background: "#1E293B", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "8px 12px", fontSize: 12, fontFamily: "inherit" }}>
                      <div style={{ color: "#94A3B8", marginBottom: 4 }}>{label}</div>
                      <div style={{ color: "#93C5FD", fontWeight: 700 }}>{fmtDuration(payload[0].payload.seconds)}</div>
                    </div>
                  );
                }}
              />
              <Area type="monotone" dataKey="hours" stroke="#93C5FD" fill="url(#trendGrad)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
        </Card>
      </div>
    </div>
  );
}

// ─── HERO BANNER (Focus Flow top card structure, DevTrack colors) ─────────────

function HeroBanner({
  mission, saveMission, todaySeconds, dailyGoalSeconds, dailyPct,
  weeklyTargetSeconds, weekSeconds, weeklyPct,
  currentCourse, currentProject, nextCertification, nextMilestone,
  sessionsToday, setView,
}) {
  const plan = getTodayPlan();
  const yp   = Math.round(yearProgress() * 100);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(mission || { statement: "", quote: "" });

  const handleToggleEdit = () => {
    if (editing) {
      saveMission?.(draft);
      setEditing(false);
    } else {
      setDraft(mission || { statement: "", quote: "" });
      setEditing(true);
    }
  };

  return (
    <Card style={{
      padding: "24px 26px",
      background: "linear-gradient(135deg, rgba(110,231,183,0.06), rgba(59,130,246,0.04))",
      border: "1px solid rgba(255,255,255,0.08)",
    }}>
      <div className="dash-hero-grid">
        {/* Left: Greeting, Mission, CTA Row, Daily Goal Ring */}
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, marginBottom: 12, flexWrap: "wrap" }}>
            <span style={{
              display: "inline-flex", alignItems: "center", gap: 6,
              fontSize: 10, fontWeight: 700, letterSpacing: "0.06em",
              color: "#6EE7B7", background: "rgba(110,231,183,0.1)",
              border: "1px solid rgba(110,231,183,0.24)",
              padding: "4px 10px", borderRadius: 20,
            }}>
              <Compass size={11} />
              {plan ? `DAY ${plan.day} OF 365 · ${yp}% YEAR` : "MISSION CONTROL"}
            </span>
            <button
              onClick={handleToggleEdit}
              style={{
                background: "transparent", border: "1px solid rgba(255,255,255,0.08)",
                borderRadius: 6, padding: "4px 10px", cursor: "pointer",
                color: editing ? "#6EE7B7" : "#94A3B8",
                display: "inline-flex", alignItems: "center", gap: 5,
                fontSize: 10, fontWeight: 700, fontFamily: "inherit",
              }}
            >
              {editing ? <><Check size={11} /> Save</> : <><Pencil size={11} /> Edit Mission</>}
            </button>
          </div>

          <h2 style={{ fontSize: 26, fontWeight: 700, color: "#fff", margin: "0 0 8px", lineHeight: 1.2 }}>
            {getGreeting()}.
          </h2>

          {editing ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 8, marginBottom: 16 }}>
              <input
                value={draft.statement}
                onChange={(e) => setDraft({ ...draft, statement: e.target.value })}
                placeholder="Mission statement"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, padding: "8px 12px", fontSize: 13, color: "#fff", fontFamily: "inherit" }}
              />
              <input
                value={draft.quote}
                onChange={(e) => setDraft({ ...draft, quote: e.target.value })}
                placeholder="Daily quote"
                style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 8, padding: "8px 12px", fontSize: 12, color: "#94A3B8", fontFamily: "inherit" }}
              />
            </div>
          ) : (
            <div style={{ marginBottom: 18 }}>
              <p style={{ fontSize: 13, color: "#CBD5E1", margin: "0 0 4px", lineHeight: 1.5 }}>
                {mission?.statement || "Become an AI / Software Engineer in ~1 year."}
              </p>
              <p style={{ fontSize: 11, color: "#64748B", fontStyle: "italic", margin: 0 }}>
                "{mission?.quote || "Consistency beats intensity."}" · {sessionsToday} session{sessionsToday === 1 ? "" : "s"} logged today
              </p>
            </div>
          )}

          {/* Action buttons */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: 20 }}>
            <button
              onClick={() => setView?.("timer")}
              style={{
                display: "inline-flex", alignItems: "center", gap: 7,
                padding: "9px 16px", borderRadius: 8, border: "none",
                background: "#6EE7B7", color: "#000",
                fontSize: 12, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
              }}
            >
              <Play size={13} fill="#000" /> Start Timer
            </button>
            <button
              onClick={() => setView?.("dailyPlan")}
              style={{
                display: "inline-flex", alignItems: "center", gap: 7,
                padding: "9px 16px", borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.12)",
                background: "rgba(255,255,255,0.03)", color: "#E2E8F0",
                fontSize: 12, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
              }}
            >
              <CalendarDays size={13} /> Daily Plan
            </button>
          </div>

          {/* Daily Goal Ring strip */}
          <div style={{
            display: "flex", alignItems: "center", gap: 14,
            padding: "12px 14px", borderRadius: 10,
            background: "rgba(255,255,255,0.025)",
            border: "1px solid rgba(255,255,255,0.06)",
            maxWidth: 420,
          }}>
            <ProgressRing pct={dailyPct} color="#6EE7B7" size={48} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginBottom: 4 }}>
                <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "#64748B" }}>
                  DAILY STUDY GOAL
                </span>
                <span style={{ fontSize: 10, fontWeight: 700, color: "#6EE7B7" }}>{dailyPct}%</span>
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#fff", marginBottom: 6 }}>
                {fmtDuration(todaySeconds)} / {dailyGoalSeconds ? fmtDuration(dailyGoalSeconds) : "0m"} focused
              </div>
              <div style={{ height: 4, borderRadius: 4, background: "rgba(255,255,255,0.07)", overflow: "hidden" }}>
                <div style={{ width: `${dailyPct}%`, height: "100%", background: "#6EE7B7", borderRadius: 4, transition: "width 0.4s ease" }} />
              </div>
            </div>
          </div>
        </div>

        {/* Right: Structured Mission Snapshot (2x2 + weekly target strip) */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="dash-snapshot-grid">
            <MissionTile
              label="CURRENT COURSE"
              value={currentCourse?.item || "Not set"}
              sub={currentCourse?.status}
            />
            <MissionTile
              label="CURRENT PROJECT"
              value={currentProject?.name || "Not set"}
              sub={currentProject?.seconds ? `${fmtDuration(currentProject.seconds)} logged` : undefined}
            />
            <MissionTile
              label="NEXT CERTIFICATION"
              value={nextCertification?.certificate || "None queued"}
              sub={nextCertification?.provider}
            />
            <MissionTile
              label="NEXT MILESTONE"
              value={nextMilestone?.goal || "None set"}
              sub={nextMilestone?.deadline}
            />
          </div>
          <div style={{
            display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
            background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.06)",
            borderRadius: 10, padding: "10px 14px",
          }}>
            <div>
              <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", color: "#64748B", marginBottom: 2 }}>
                WEEKLY TARGET
              </div>
              <div style={{ fontSize: 12, fontWeight: 700, color: "#fff" }}>
                {fmtH(weekSeconds)} of {fmtH(weeklyTargetSeconds)}
              </div>
            </div>
            <div style={{ fontSize: 15, fontWeight: 700, color: "#93C5FD" }}>{weeklyPct}%</div>
          </div>
        </div>
      </div>
    </Card>
  );
}

function ProgressRing({ pct, color, size = 48 }) {
  const stroke = 4;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, pct)) / 100) * c;
  return (
    <svg width={size} height={size} style={{ flexShrink: 0, transform: "rotate(-90deg)" }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
      <circle
        cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke}
        strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
        style={{ transition: "stroke-dashoffset 0.5s ease" }}
      />
      <text
        x={size / 2} y={size / 2 + 4} textAnchor="middle"
        fill="#fff" fontSize="11" fontWeight="700"
        style={{ transform: "rotate(90deg)", transformOrigin: `${size / 2}px ${size / 2}px`, fontFamily: "inherit" }}
      >
        {pct}%
      </text>
    </svg>
  );
}

function MissionTile({ label, value, sub }) {
  return (
    <div style={{
      background: "rgba(255,255,255,0.03)",
      border: "1px solid rgba(255,255,255,0.06)",
      borderRadius: 10, padding: "12px 14px", minWidth: 0,
    }}>
      <div style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.08em", color: "#64748B", marginBottom: 4 }}>
        {label}
      </div>
      <div style={{
        fontSize: 12, fontWeight: 700, color: "#fff",
        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
      }}>
        {value}
      </div>
      {sub && (
        <div style={{ fontSize: 10, color: "#64748B", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {sub}
        </div>
      )}
    </div>
  );
}

// ─── KPI CARD (Focus Flow sleek 4-up card structure) ──────────────────────────

function KpiCard({ icon: Icon, color, badge, badgeColor, value, label, sub, pct = 0 }) {
  const pillColor = badgeColor || color;
  return (
    <div style={{
      background: "linear-gradient(135deg, rgba(255,255,255,0.04), rgba(255,255,255,0.015))",
      border: "1px solid rgba(255,255,255,0.08)",
      borderRadius: 12,
      padding: "16px 18px",
      display: "flex",
      flexDirection: "column",
      gap: 12,
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 9,
          background: `${color}18`,
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon size={16} color={color} />
        </div>
        {badge && (
          <span style={{
            fontSize: 10, fontWeight: 700,
            color: pillColor, background: `${pillColor}16`,
            border: `1px solid ${pillColor}33`,
            padding: "2px 8px", borderRadius: 999,
            whiteSpace: "nowrap",
          }}>
            {badge}
          </span>
        )}
      </div>

      <div>
        <div style={{ fontSize: 24, fontWeight: 700, color: "#fff", lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: 10, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em", marginTop: 4 }}>{label}</div>
        {sub && <div style={{ fontSize: 10, color: "#64748B", marginTop: 2 }}>{sub}</div>}
      </div>

      <div style={{ height: 4, borderRadius: 4, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
        <div style={{
          width: `${Math.min(100, Math.max(0, pct))}%`,
          height: "100%",
          background: color,
          borderRadius: 4,
          transition: "width 0.4s ease",
        }} />
      </div>
    </div>
  );
}

// ─── SESSION ROW ──────────────────────────────────────────────────────────────

function SessionRow({ e, categories, projects, deleteEntry }) {
  const [hovered, setHovered] = useState(false);
  const [confirming, setConfirming] = useState(false);

  const cat  = categories.find((c) => c.id === e.categoryId);
  const proj = projects.find((p) => p.id === e.project);
  const addedAt = e.createdAt ? (() => {
    const d = new Date(e.createdAt);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  })() : null;

  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => { setHovered(false); setConfirming(false); }}
      style={{
        display: "flex", alignItems: "center", gap: 10, padding: "8px 10px",
        borderRadius: 8,
        background: hovered ? "rgba(255,255,255,0.04)" : "rgba(255,255,255,0.02)",
        transition: "background 0.15s",
      }}
    >
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: cat?.color || "#475569", flexShrink: 0 }} />
      <span style={{ fontSize: 12, color: "#CBD5E1", flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {cat?.name || "Unknown"}
      </span>
      {proj && (
        <span style={{ fontSize: 10, padding: "2px 8px", borderRadius: 10, background: `${proj.color}20`, color: proj.color, fontWeight: 700, flexShrink: 0 }}>
          {proj.name}
        </span>
      )}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1, flexShrink: 0 }}>
        <span style={{ fontSize: 10, color: "#64748B" }}>{e.date}</span>
        {addedAt && <span style={{ fontSize: 9, color: "#475569", fontWeight: 700 }}>{addedAt}</span>}
      </div>
      <span style={{ fontSize: 12, fontWeight: 700, color: "#fff", minWidth: 46, textAlign: "right", flexShrink: 0 }}>
        {fmtDuration(e.duration)}
      </span>

      {hovered && !confirming && (
        <button
          onClick={() => setConfirming(true)}
          title="Delete session"
          style={{
            background: "transparent", border: "none", cursor: "pointer",
            color: "#64748B", padding: "2px 4px", borderRadius: 4,
            display: "flex", alignItems: "center", transition: "color 0.15s", flexShrink: 0,
          }}
          onMouseEnter={(ev) => ev.currentTarget.style.color = "#FCA5A5"}
          onMouseLeave={(ev) => ev.currentTarget.style.color = "#64748B"}
        >
          <Trash2 size={13} />
        </button>
      )}

      {confirming && (
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
          <span style={{ fontSize: 10, color: "#FCA5A5", fontWeight: 700 }}>DELETE?</span>
          <button
            onClick={() => deleteEntry(e.id)}
            style={{ fontSize: 10, fontWeight: 700, fontFamily: "inherit", padding: "2px 7px", borderRadius: 4, border: "1px solid rgba(252,165,165,0.4)", background: "rgba(252,165,165,0.12)", color: "#FCA5A5", cursor: "pointer" }}
          >
            YES
          </button>
          <button
            onClick={() => setConfirming(false)}
            style={{ fontSize: 10, fontWeight: 700, fontFamily: "inherit", padding: "2px 7px", borderRadius: 4, border: "1px solid rgba(100,116,139,0.3)", background: "rgba(100,116,139,0.1)", color: "#94A3B8", cursor: "pointer" }}
          >
            NO
          </button>
        </div>
      )}
    </div>
  );
}

function SectionLabel({ children, style = {} }) {
  return (
    <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "#64748B", marginBottom: 12, ...style }}>
      {children}
    </div>
  );
}

// ─── CERTIFICATION ROADMAP ────────────────────────────────────────────────────

function CertificationRoadmapCard() {
  const dayNum = todayDayNum();
  const active = activeCertifications(dayNum);
  const next = nextSyllabusCertification(dayNum);
  const doneCount = PLANNED_CERTIFICATIONS.filter((c) => certStatus(c, dayNum) === "done").length;

  if (dayNum < 1 || dayNum > 365) return null;

  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14, gap: 8, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <Award size={15} color="#FCD34D" />
          <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em" }}>
            CERTIFICATION ROADMAP
          </span>
        </div>
        <span style={{ fontSize: 11, color: "#64748B" }}>
          {doneCount} of {PLANNED_CERTIFICATIONS.length} completed
        </span>
      </div>

      <div className="dash-snapshot-grid">
        <div style={{ padding: "12px 14px", borderRadius: 10, background: "rgba(252,211,77,0.06)", border: "1px solid rgba(252,211,77,0.2)" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#FCD34D", letterSpacing: "0.05em", marginBottom: 6 }}>
            WORKING ON NOW
          </div>
          {active.length > 0 ? (
            active.map((c) => (
              <div key={c.name} style={{ fontSize: 12, color: "#E2E8F0", fontWeight: 600, marginBottom: 2 }}>
                {c.name} <span style={{ color: "#64748B", fontWeight: 400 }}>· {c.provider}</span>
              </div>
            ))
          ) : (
            <div style={{ fontSize: 12, color: "#64748B" }}>Nothing scheduled today — a light day.</div>
          )}
        </div>

        <div style={{ padding: "12px 14px", borderRadius: 10, background: "rgba(196,181,253,0.06)", border: "1px solid rgba(196,181,253,0.2)" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#C4B5FD", letterSpacing: "0.05em", marginBottom: 6 }}>
            NEXT UP
          </div>
          {next ? (
            <div style={{ fontSize: 12, color: "#E2E8F0", fontWeight: 600 }}>
              {next.name} <span style={{ color: "#64748B", fontWeight: 400 }}>· {next.provider}</span>
              <div style={{ fontSize: 11, color: "#64748B", fontWeight: 400, marginTop: 2 }}>
                Starts Day {next.startDay} (Week {next.startWeek})
              </div>
            </div>
          ) : (
            <div style={{ fontSize: 12, color: "#64748B" }}>You've reached the final certification track.</div>
          )}
        </div>
      </div>
    </Card>
  );
}

// ─── TODAY'S 4-TRACK PLAN STRIP ───────────────────────────────────────────────

function DailyPlanStrip({ markDayComplete, isDayComplete, toggleTrackComplete, isTrackComplete }) {
  const plan = getTodayPlan();
  const yp   = Math.round(yearProgress() * 100);
  const done = plan && isDayComplete ? isDayComplete(plan.day) : false;

  if (!plan) return null;

  const dsaResolved = (plan.dsaTopic || []).map(classifyDsaTopic).filter(Boolean);
  const tracks = [
    { key: "t1", icon: <BookOpen size={13} color="#93C5FD" />, label: "LEARN",    content: trackContent(plan, "t1"), color: "#93C5FD", time: plan.dayType === "sunday" ? "90m" : "60m" },
    { key: "t2", icon: <Code2    size={13} color="#6EE7B7" />, label: "PRACTICE", content: trackContent(plan, "t2"), color: "#6EE7B7", time: plan.dayType === "sunday" ? "75m" : "45m" },
    {
      key: "t3", icon: <Brain size={13} color="#FCD34D" />, label: "DSA", content: trackContent(plan, "t3"), color: "#FCD34D",
      time: plan.dayType === "sunday" ? "75m" : "45m",
      badge: dsaResolved[0] && (
        <span style={{
          fontSize: 8, fontWeight: 700, padding: "1px 5px", borderRadius: 3,
          color: DIFFICULTY_COLORS[dsaResolved[0].difficulty] || "#94A3B8",
          background: `${DIFFICULTY_COLORS[dsaResolved[0].difficulty] || "#94A3B8"}1A`,
        }}>
          {dsaResolved[0].difficulty}
        </span>
      ),
    },
    { key: "t4", icon: <Wrench size={13} color="#FB923C" />, label: "PROJECT", content: trackContent(plan, "t4"), color: "#FB923C", time: plan.dayType === "sunday" ? "60m" : "30m" },
  ];

  const handleDone = () => {
    markDayComplete?.(plan.day);
  };

  return (
    <Card style={{ background: "linear-gradient(135deg, rgba(110,231,183,0.05), rgba(147,197,253,0.03))" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <CalendarDays size={15} color="#6EE7B7" />
          <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em" }}>
            TODAY'S PLAN — DAY {plan.day} / 365
          </span>
          <span style={{
            fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 6,
            background: plan.dayType === "sunday" ? "rgba(252,211,77,0.12)" : "rgba(147,197,253,0.1)",
            color: plan.dayType === "sunday" ? "#FCD34D" : "#93C5FD",
          }}>
            {plan.dayType === "sunday" ? "DEEP WORK · 5h" : "STUDY DAY · 3h"}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <div style={{ width: 64, height: 5, borderRadius: 3, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
              <div style={{ width: `${yp}%`, height: "100%", background: "#6EE7B7", borderRadius: 3, transition: "width 0.5s" }} />
            </div>
            <span style={{ fontSize: 10, color: "#6EE7B7", fontWeight: 700 }}>{yp}%</span>
          </div>
          {!done ? (
            <button
              onClick={handleDone}
              style={{
                display: "flex", alignItems: "center", gap: 5,
                background: "rgba(110,231,183,0.1)", border: "1px solid rgba(110,231,183,0.3)",
                color: "#6EE7B7", borderRadius: 8, padding: "6px 12px",
                fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
              }}
            >
              <CheckCircle2 size={12} /> Mark Done
            </button>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#6EE7B7", fontSize: 11, fontWeight: 700 }}>
              <Trophy size={12} /> Day {plan.day} Complete
            </div>
          )}
        </div>
      </div>

      <div style={{ fontSize: 11, color: "#64748B", marginBottom: 4, fontStyle: "italic" }}>
        Volume {plan.volume} — {plan.volumeTitle} · {stageLabel(plan)}
      </div>
      <div style={{ fontSize: 15, fontWeight: 700, color: "#E2E8F0", marginBottom: 14 }}>
        {plan.focus}
      </div>

      {/* 2x2 Track Grid */}
      <div className="dash-tracks-grid" style={{ marginBottom: 12 }}>
        {tracks.map((t) => (
          <TrackMini
            key={t.key}
            {...t}
            done={isTrackComplete ? isTrackComplete(plan.day, t.key) : false}
            onToggle={() => toggleTrackComplete?.(plan.day, t.key)}
          />
        ))}
      </div>

      {/* DSA target + certification chips */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: (plan.weeklyMiniProject?.length || dsaResolved.length) ? 10 : 0 }}>
        {plan.dsaTarget != null && (
          <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, color: "#FCD34D", background: "rgba(252,211,77,0.1)", border: "1px solid rgba(252,211,77,0.25)", borderRadius: 8, padding: "5px 10px" }}>
            <Target size={12} /> Solve {plan.dsaTarget} today — {plan.dsaRunningTotal}/{plan.dsaYearTotal ?? DSA_YEAR_TARGET} this year
          </span>
        )}
        {joinField(plan.certification) && (
          <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11, fontWeight: 700, color: "#C4B5FD", background: "rgba(196,181,253,0.1)", border: "1px solid rgba(196,181,253,0.25)", borderRadius: 8, padding: "5px 10px" }}>
            <Award size={12} /> {joinField(plan.certification)}
          </span>
        )}
      </div>

      {dsaResolved.length > 0 && (dsaResolved[0].leetcodeUrl || dsaResolved[0].hackerrankUrl) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginBottom: plan.weeklyMiniProject?.length ? 10 : 0 }}>
          {dsaResolved.map((r, i) => (
            <span key={i} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 10 }}>
              {r.leetcodeUrl && (
                <a href={r.leetcodeUrl} target="_blank" rel="noreferrer" style={{ color: "#FCD34D", display: "flex", alignItems: "center", gap: 3, textDecoration: "none" }}>
                  {r.topic} on LeetCode <ExternalLink size={9} />
                </a>
              )}
              {r.hackerrankUrl && (
                <a href={r.hackerrankUrl} target="_blank" rel="noreferrer" style={{ color: "#6EE7B7", display: "flex", alignItems: "center", gap: 3, textDecoration: "none" }}>
                  HackerRank <ExternalLink size={9} />
                </a>
              )}
            </span>
          ))}
        </div>
      )}

      {plan.weeklyMiniProject?.length > 0 && (
        <div style={{ marginTop: 4, padding: "10px 12px", borderRadius: 8, background: "rgba(110,231,183,0.06)", border: "1px solid rgba(110,231,183,0.2)" }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: "#6EE7B7", letterSpacing: "0.05em", marginBottom: 4 }}>WEEKLY MINI PROJECT</div>
          <div style={{ fontSize: 12, color: "#CBD5E1" }}>{joinField(plan.weeklyMiniProject)}</div>
        </div>
      )}
    </Card>
  );
}

function TrackMini({ icon, label, content, color, time, done, onToggle, badge }) {
  return (
    <div
      onClick={onToggle}
      style={{
        borderRadius: 10, padding: "12px 13px", cursor: "pointer",
        background: done ? `${color}0D` : "rgba(255,255,255,0.02)",
        border: `1px solid ${done ? color + "44" : "rgba(255,255,255,0.06)"}`,
        transition: "all 0.15s",
        display: "flex", flexDirection: "column", justifyContent: "space-between",
      }}
    >
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            {icon}
            <span style={{ fontSize: 9, fontWeight: 700, color: "#64748B", letterSpacing: "0.05em" }}>{label}</span>
          </div>
          {done ? <CheckCircle2 size={14} color={color} /> : <Circle size={14} color="#334155" />}
        </div>
        <div style={{
          fontSize: 12, color: done ? "#64748B" : "#CBD5E1", lineHeight: 1.45,
          textDecoration: done ? "line-through" : "none", marginBottom: 8,
        }}>
          {content}
        </div>
      </div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontSize: 9, color, fontWeight: 700 }}>{time}</span>
        {badge}
      </div>
    </div>
  );
}

// ─── TASK CLIPBOARD ───────────────────────────────────────────────────────────

const CLIPBOARD_TRACKS = [
  { key: "t1", label: "Learn",    icon: <BookOpen size={11} />, color: "#93C5FD" },
  { key: "t2", label: "Practice", icon: <Code2    size={11} />, color: "#6EE7B7" },
  { key: "t3", label: "DSA",      icon: <Brain    size={11} />, color: "#FCD34D" },
  { key: "t4", label: "Project",  icon: <Wrench   size={11} />, color: "#FB923C" },
];
const UPCOMING_WINDOW_DAYS = 14;
const PAGE_SIZE = 25;

function TaskClipboard({ isTrackComplete, toggleTrackComplete }) {
  const todayNum = todayDayNum();
  const [tab, setTab] = useState("missed");
  const [typeFilter, setTypeFilter] = useState(() => new Set(CLIPBOARD_TRACKS.map((t) => t.key)));
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(PAGE_SIZE);

  const done = (day, key) => (isTrackComplete ? isTrackComplete(day, key) : false);
  const allTasks = useMemoTasks(todayNum);
  const q = query.trim().toLowerCase();

  const filtered = allTasks.filter((task) => {
    if (tab === "missed" && !(task.day < todayNum && !done(task.day, task.key))) return false;
    if (tab === "upcoming" && !(task.day >= todayNum && task.day < todayNum + UPCOMING_WINDOW_DAYS && !done(task.day, task.key))) return false;
    if (!typeFilter.has(task.key)) return false;
    if (q && !task.content.toLowerCase().includes(q) && !String(task.day).includes(q)) return false;
    return true;
  });

  const visible = filtered.slice(0, limit);
  const missedTotal = allTasks.filter((t) => t.day < todayNum && !done(t.day, t.key)).length;
  const upcomingTotal = allTasks.filter((t) => t.day >= todayNum && t.day < todayNum + UPCOMING_WINDOW_DAYS && !done(t.day, t.key)).length;

  const toggleType = (key) => {
    setTypeFilter((prev) => {
      const next = new Set(prev);
      next.has(key) ? next.delete(key) : next.add(key);
      return next.size ? next : prev;
    });
    setLimit(PAGE_SIZE);
  };

  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <ClipboardList size={15} color="#C4B5FD" />
          <span style={{ fontSize: 11, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.06em" }}>TASK CLIPBOARD</span>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => { setTab("missed"); setLimit(PAGE_SIZE); }} style={clipTabBtn(tab === "missed", "#FCA5A5")}>
            Missed ({missedTotal})
          </button>
          <button onClick={() => { setTab("upcoming"); setLimit(PAGE_SIZE); }} style={clipTabBtn(tab === "upcoming", "#93C5FD")}>
            Upcoming ({upcomingTotal})
          </button>
        </div>
      </div>

      {/* Search + type filter pills */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 12 }}>
        <div style={{
          display: "flex", alignItems: "center", gap: 6, flex: "1 1 180px",
          background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
          borderRadius: 8, padding: "6px 10px",
        }}>
          <Search size={12} color="#64748B" />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(PAGE_SIZE); }}
            placeholder="Search a task or day..."
            style={{ flex: 1, background: "none", border: "none", outline: "none", color: "#E2E8F0", fontSize: 12, fontFamily: "inherit", padding: 0 }}
          />
          {query && (
            <button onClick={() => setQuery("")} style={{ background: "none", border: "none", cursor: "pointer", color: "#64748B", display: "flex", padding: 0 }}>
              <X size={12} />
            </button>
          )}
        </div>

        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {CLIPBOARD_TRACKS.map((t) => {
            const active = typeFilter.has(t.key);
            return (
              <button key={t.key} onClick={() => toggleType(t.key)} style={clipTypePill(active, t.color)}>
                {t.icon} {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Task list */}
      <div style={{ maxHeight: 340, overflowY: "auto", display: "flex", flexDirection: "column", gap: 6, paddingRight: 4 }}>
        {visible.length === 0 && (
          <div style={{ fontSize: 12, color: "#475569", padding: "16px 4px", textAlign: "center" }}>
            {tab === "missed" ? "No missed tasks matching this filter — nice." : "No upcoming tasks matching this filter."}
          </div>
        )}
        {visible.map((task) => (
          <ClipboardTaskRow
            key={`${task.day}-${task.key}`}
            task={task}
            done={done(task.day, task.key)}
            onToggle={() => toggleTrackComplete?.(task.day, task.key)}
          />
        ))}
      </div>

      {filtered.length > limit && (
        <button
          onClick={() => setLimit((l) => l + PAGE_SIZE)}
          style={{ ...pillBtn("#C4B5FD"), marginTop: 10, width: "100%", justifyContent: "center" }}
        >
          Show {Math.min(PAGE_SIZE, filtered.length - limit)} more
        </button>
      )}
    </Card>
  );
}

function useMemoTasks(todayNum) {
  return useMemo(() => {
    const tasks = [];
    PLAN_365.forEach((d) => {
      CLIPBOARD_TRACKS.forEach((t) => {
        tasks.push({ day: d.day, key: t.key, type: t.label, color: t.color, icon: t.icon, content: trackContent(d, t.key), stage: stageLabel(d) });
      });
    });
    return tasks;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayNum]);
}

function ClipboardTaskRow({ task, done, onToggle }) {
  const date = dateForDay(task.day);
  const dateLabel = date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
  return (
    <div
      onClick={onToggle}
      title={done ? "Mark this task incomplete" : "Mark this task complete"}
      style={{
        display: "flex", alignItems: "flex-start", gap: 10, cursor: "pointer",
        padding: "8px 10px", borderRadius: 8,
        background: done ? "rgba(110,231,183,0.05)" : "rgba(255,255,255,0.02)",
        border: done ? "1px solid rgba(110,231,183,0.2)" : "1px solid rgba(255,255,255,0.05)",
      }}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onToggle?.(); }}
        style={{ background: "none", border: "none", cursor: "pointer", padding: 0, marginTop: 1, display: "flex", flexShrink: 0 }}
      >
        {done ? <CheckCircle2 size={15} color="#6EE7B7" /> : <Circle size={15} color="#475569" />}
      </button>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 2 }}>
          <span style={{ fontSize: 10, fontWeight: 700, color: "#64748B" }}>Day {task.day}</span>
          <span style={{ fontSize: 10, color: "#475569" }}>{dateLabel}</span>
          <span style={{
            fontSize: 9, fontWeight: 700, color: task.color, background: `${task.color}1A`,
            padding: "1px 6px", borderRadius: 4, letterSpacing: "0.04em",
          }}>
            {task.type.toUpperCase()}
          </span>
        </div>
        <div style={{
          fontSize: 12, color: done ? "#64748B" : "#CBD5E1", lineHeight: 1.4,
          textDecoration: done ? "line-through" : "none",
        }}>
          {task.content}
        </div>
      </div>
    </div>
  );
}

// ─── CONSISTENCY CARDS (split cleanly for the 2-column layout) ────────────────

function WeeklyConsistencyCard({ engineState = {}, setView }) {
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const dayNum = Math.floor((d - new Date("2026-07-01T00:00:00")) / 86400000) + 1;
    const done   = !!(engineState.completedDays || {})[dayNum];
    days.push({ dayNum, date: d, done, label: d.toLocaleDateString(undefined, { weekday: "short" }) });
  }

  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <SectionLabel style={{ marginBottom: 0 }}>LAST 7 DAYS</SectionLabel>
        {setView && (
          <button onClick={() => setView("allDays")} className="dash-inline-link">
            All Days <ArrowRight size={11} />
          </button>
        )}
      </div>

      <div style={{ display: "flex", gap: 6, marginBottom: 18 }}>
        {days.map((d) => (
          <div key={d.dayNum} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 5 }}>
            <span style={{ fontSize: 9, color: "#64748B", fontWeight: 700 }}>{d.label.toUpperCase()}</span>
            <div style={{
              width: 30, height: 30, borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center",
              background: d.done ? "rgba(110,231,183,0.15)" : "rgba(255,255,255,0.03)",
              border: `1px solid ${d.done ? "#6EE7B744" : "rgba(255,255,255,0.06)"}`,
            }}>
              {d.done
                ? <CheckCircle2 size={13} color="#6EE7B7" />
                : <span style={{ fontSize: 10, color: "#475569" }}>{d.date.getDate()}</span>}
            </div>
          </div>
        ))}
      </div>

      <SectionLabel style={{ marginBottom: 8 }}>NEXT 3 DAYS</SectionLabel>
      <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
        {[1, 2, 3].map((offset) => {
          const d      = new Date(); d.setDate(d.getDate() + offset);
          const dayNum = Math.floor((d - new Date("2026-07-01T00:00:00")) / 86400000) + 1;
          const p      = PLAN_365[dayNum - 1];
          if (!p) return null;
          return (
            <div key={offset} style={{
              display: "flex", alignItems: "center", gap: 10, padding: "7px 10px",
              borderRadius: 8, background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)",
            }}>
              <span style={{ fontSize: 10, color: "#64748B", minWidth: 26, fontWeight: 700 }}>+{offset}d</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 11, color: "#CBD5E1", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {p.focus}
                </div>
                <div style={{ fontSize: 9, color: "#64748B", marginTop: 1 }}>{joinField(p.dsaTopic)}</div>
              </div>
              <span style={{ fontSize: 9, color: p.dayType === "sunday" ? "#FCD34D" : "#64748B", fontWeight: 700, flexShrink: 0 }}>
                {p.dayType === "sunday" ? "5h" : "3h"}
              </span>
            </div>
          );
        })}
      </div>
    </Card>
  );
}

function ConsistencyMetricsCard({ completedDays, missedDays, missedCount, dsaSolved, githubCommits, readiness }) {
  const TRACK_COLORS = {
    fullstack: "#6EE7B7", dsa: "#FCD34D", coreCS: "#93C5FD", aiml: "#C4B5FD", placement: "#FB923C",
  };
  const TRACK_LABELS = {
    fullstack: "Full Stack", dsa: "DSA", coreCS: "Core CS", aiml: "AI/ML", placement: "Placement",
  };

  return (
    <Card>
      <SectionLabel>CONSISTENCY PROGRESS</SectionLabel>

      <div className="dash-stats-mini-grid" style={{ marginBottom: 16 }}>
        <BigStat value={completedDays} label="DAYS DONE"  sub="/ 365"                  color="#6EE7B7" />
        <BigStat value={missedCount}   label="MISSED"     sub="days"                   color="#FCA5A5" />
        <BigStat value={dsaSolved}     label="DSA SOLVED" sub={`/ ${DSA_YEAR_TARGET}`} color="#FCD34D" />
        <BigStat value={githubCommits} label="COMMITS"    sub="total"                  color="#93C5FD" />
      </div>

      {missedCount > 0 && (
        <div style={{
          display: "flex", flexDirection: "column", gap: 4,
          padding: "10px 12px", marginBottom: 16, borderRadius: 8,
          background: "rgba(252,165,165,0.08)", border: "1px solid rgba(252,165,165,0.25)",
        }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: "#FCA5A5" }}>
            {missedCount} missed day{missedCount > 1 ? "s" : ""} — catch up when ready
          </span>
          <span style={{ fontSize: 10, color: "#94A3B8" }}>
            {missedDays.slice(0, 5).map((d) => `Day ${d.day}`).join(", ")}
            {missedDays.length > 5 ? `, +${missedDays.length - 5} more` : ""}
          </span>
        </div>
      )}

      {readiness && (
        <div style={{ display: "flex", flexDirection: "column", gap: 9 }}>
          {Object.entries(TRACK_LABELS).map(([key, label]) => {
            const pct = readiness.byTrack?.[key] || 0;
            return (
              <div key={key}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 3 }}>
                  <span style={{ fontSize: 10, color: "#94A3B8" }}>{label}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: TRACK_COLORS[key] }}>{pct}%</span>
                </div>
                <div style={{ height: 5, borderRadius: 3, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: TRACK_COLORS[key], borderRadius: 3, transition: "width 0.5s" }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </Card>
  );
}

function BigStat({ value, label, sub, color }) {
  return (
    <div style={{
      textAlign: "center", padding: "10px 6px", borderRadius: 8,
      background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.05)",
    }}>
      <div style={{ fontSize: 20, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 9, fontWeight: 700, color: "#94A3B8", letterSpacing: "0.05em", marginTop: 2 }}>{label}</div>
      <div style={{ fontSize: 9, color: "#64748B", marginTop: 1 }}>{sub}</div>
    </div>
  );
}

const pillBtn = (color) => ({
  display: "flex", alignItems: "center", gap: 6,
  background: `${color}1A`, border: `1px solid ${color}55`,
  color, borderRadius: 8, padding: "8px 12px", fontSize: 12, fontWeight: 700,
  cursor: "pointer", fontFamily: "inherit",
});

const clipTabBtn = (active, color) => ({
  background: active ? `${color}1A` : "rgba(255,255,255,0.03)",
  border: active ? `1px solid ${color}55` : "1px solid rgba(255,255,255,0.08)",
  color: active ? color : "#94A3B8",
  borderRadius: 8, padding: "6px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
});

const clipTypePill = (active, color) => ({
  display: "flex", alignItems: "center", gap: 5,
  background: active ? `${color}1A` : "rgba(255,255,255,0.03)",
  border: active ? `1px solid ${color}55` : "1px solid rgba(255,255,255,0.08)",
  color: active ? color : "#64748B",
  borderRadius: 8, padding: "5px 9px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
});
