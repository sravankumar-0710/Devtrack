import { useState, useMemo } from "react";
import {
  BarChart, Bar, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import {
  Clock, Calendar, Flame, Zap, Compass,
  CalendarDays, Trophy, Award, Target, Play, ArrowRight,
} from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckListIcon, BookOpen01Icon, SourceCodeIcon, Brain02Icon, Wrench01Icon,
  Search01Icon, Cancel01Icon, CheckmarkCircle02Icon, CircleIcon, Delete02Icon,
} from "@hugeicons/core-free-icons";
import MagicBento           from "../components/MagicBento";
import AnimatedList         from "../components/AnimatedList";
import CountUp              from "../components/CountUp";
import { ActivityGoalCard } from "../components/ActivityGoalCard";
import {
  fmtDuration, fmtH, today,
  buildDailyChartData, buildCategoryData,
} from "../utils/helpers";
import {
  getTodayPlan, yearProgress, todayDayNum, PLAN_365, dateForDay, joinField, stageLabel, DSA_YEAR_TARGET, getPlanStartDate,
} from "../data/curriculum365";
import { classifyDsaTopic } from "../data/dsaTopicGuide";

// Map the 4 legacy track keys (kept for Firebase-state backward-compat) onto syllabus fields.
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

function DurationTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: "#191919", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 10, padding: "8px 12px", fontSize: 12, fontFamily: "inherit", boxShadow: "0 12px 28px rgba(0,0,0,0.5)" }}>
      <div style={{ color: "rgba(244, 244, 244,0.6)", marginBottom: 4 }}>{label}</div>
      <div style={{ color: "#f4f4f4", fontWeight: 700 }}>{fmtDuration(payload[0].payload.seconds)}</div>
    </div>
  );
}

const RANK_BAR_FILLS = [
  "linear-gradient(90deg, var(--red-oxblood), var(--red-core), var(--red-bright))",
  "#f4f4f4",
  "#b8b8b8",
  "#8c8c8c",
  "#666666",
  "#4a4a4a",
];

/**
 * Dashboard — lean daily command center without duplicate metrics or
 * cards that already have dedicated pages (Reports, Certifications, Daily Plan).
 */
export function Dashboard({
  setView,
  entries = [], categories = [], projects = [], goals = {}, activityGoals = [],
  todaySeconds = 0, weekSeconds = 0, streak = 0, deleteEntry,
  roadmapItems = [], certifications = [], mission,
  markDayComplete, isDayComplete, toggleTrackComplete, isTrackComplete,
  engineState = {}, readiness = null,
}) {
  const dailyData = buildDailyChartData(entries);
  const catData   = buildCategoryData(entries, categories);

  const recentEntries = [...entries]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 8);

  const sessionsToday = entries.filter((e) => e.date === today()).length;

  // Derived consistency metrics
  const completedMap  = engineState.completedDays || {};
  const completedDays = Object.keys(completedMap).length;
  const todayNum      = todayDayNum();
  const missedDays    = PLAN_365.filter((d) => d.day < todayNum && !completedMap[d.day]);
  const missedCount   = missedDays.length;
  const dsaSolved     = Object.values(engineState.dsaSolved || {}).reduce((a, b) => a + b, 0);
  const githubCommits = Object.values(engineState.githubCommits || {}).reduce((a, b) => a + b, 0);

  // Goal percentages
  const dailyPct  = goals.daily  ? Math.min(100, Math.round((todaySeconds / goals.daily) * 100)) : 0;
  const weeklyPct = goals.weekly ? Math.min(100, Math.round((weekSeconds / goals.weekly) * 100)) : 0;
  const planPct   = Math.round((completedDays / 365) * 100);

  // Active focus items (only live collections that still have UI pages)
  const currentCourse = roadmapItems.find((r) => r.status === "In Progress") || roadmapItems[0];
  const nextCertification = certifications.find((c) => c.status !== "Completed");
  const currentProjectTracked = [...projects]
    .map((p) => ({ ...p, seconds: entries.filter((e) => e.project === p.id).reduce((a, b) => a + b.duration, 0) }))
    .sort((a, b) => b.seconds - a.seconds)[0];

  const todayDay   = new Date().getDay();
  const todayStr   = today();
  const todayGoals = activityGoals.filter(
    (g) => g.enabled && (g.days || [0, 1, 2, 3, 4, 5, 6]).includes(todayDay)
  );

  const peakHours = Math.max(0, ...dailyData.map((d) => d.hours));

  const allBentoItems = [
    {
      id: "hero",
      column: "top",
      colSpan: 4,
      padding: "26px 30px",
      content: (
        <HeroBanner
          mission={mission}
          sessionsToday={sessionsToday}
          currentCourse={currentCourse}
          currentProject={currentProjectTracked}
          nextCertification={nextCertification}
          setView={setView}
        />
      ),
    },
    {
      id: "kpi-today",
      column: "top",
      colSpan: 1,
      padding: "20px 22px",
      content: (
        <KpiCard
          icon={Clock}
          color="#f4f4f4"
          badge={`${dailyPct}%`}
          value={<CountUp to={todaySeconds} duration={850} formatter={fmtDuration} />}
          label="TODAY"
          sub={goals.daily ? `Goal ${fmtH(goals.daily)}` : "No daily goal"}
          pct={dailyPct}
        />
      ),
    },
    {
      id: "kpi-week",
      column: "top",
      colSpan: 1,
      padding: "20px 22px",
      content: (
        <KpiCard
          icon={Calendar}
          color="#f4f4f4"
          badge={`${weeklyPct}%`}
          value={<CountUp to={weekSeconds} duration={950} formatter={fmtDuration} />}
          label="THIS WEEK"
          sub={goals.weekly ? `Goal ${fmtH(goals.weekly)}` : "No weekly goal"}
          pct={weeklyPct}
        />
      ),
    },
    {
      id: "kpi-streak",
      column: "top",
      colSpan: 1,
      padding: "20px 22px",
      content: (
        <KpiCard
          icon={Flame}
          color="#f4f4f4"
          badge={`${sessionsToday} today`}
          value={<CountUp to={streak} duration={750} suffix="d" />}
          label="STREAK"
          sub={streak > 0 ? "Consecutive days active" : "Log a session to start"}
          pct={streak > 0 ? Math.min(100, streak * 10) : 0}
        />
      ),
    },
    {
      id: "kpi-days",
      column: "top",
      colSpan: 1,
      padding: "20px 22px",
      content: (
        <KpiCard
          icon={Zap}
          color="#f4f4f4"
          badge={missedCount > 0 ? `${missedCount} to catch up` : "On track"}
          badgeColor={missedCount > 0 ? "#fca5a5" : "#e5e5e5"}
          badgeAlert={missedCount > 0}
          value={<CountUp to={completedDays} duration={900} />}
          label="DAYS DONE"
          sub={`${completedDays} of 365 completed`}
          pct={planPct}
        />
      ),
    },
    {
      id: "today-plan",
      column: "left",
      padding: "24px",
      content: (
        <DailyPlanStrip
          markDayComplete={markDayComplete}
          isDayComplete={isDayComplete}
          toggleTrackComplete={toggleTrackComplete}
          isTrackComplete={isTrackComplete}
          setView={setView}
        />
      ),
    },
    ...(todayGoals.length > 0 ? [{
      id: "activity-goals",
      column: "left",
      padding: "24px",
      content: (() => {
        const doneCount = todayGoals.filter((g) => {
          const done = entries.filter((e) => e.date === todayStr && e.categoryId === g.categoryId).reduce((a, b) => a + b.duration, 0);
          return done >= g.targetSeconds;
        }).length;
        const allDone = doneCount === todayGoals.length;
        return (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <SectionLabel style={{ marginBottom: 0 }}>TODAY'S ACTIVITY GOALS</SectionLabel>
              <span style={{ fontSize: 12, fontWeight: 700, color: allDone ? "#ffffff" : "var(--red-soft)" }}>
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
          </>
        );
      })(),
    }] : []),
    {
      id: "task-clipboard",
      column: "left",
      padding: "24px",
      content: (
        <TaskClipboard
          isTrackComplete={isTrackComplete}
          toggleTrackComplete={toggleTrackComplete}
        />
      ),
    },
    {
      id: "last-7-days",
      column: "left",
      padding: "24px",
      content: <LastSevenDaysCard engineState={engineState} setView={setView} />,
    },
    {
      id: "chart-week",
      column: "right",
      padding: "24px",
      content: (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <SectionLabel style={{ marginBottom: 0 }}>THIS WEEK</SectionLabel>
            {setView && (
              <button onClick={() => setView("reports")} className="dash-inline-link">
                Reports <ArrowRight size={11} />
              </button>
            )}
          </div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={dailyData} barSize={24}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
              <XAxis dataKey="day" tick={{ fill: "rgba(244, 244, 244,0.5)", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis
                tick={{ fill: "rgba(244, 244, 244,0.5)", fontSize: 11 }}
                axisLine={false}
                tickLine={false}
                width={36}
                tickFormatter={(v) => (v < 1 ? `${Math.round(v * 60)}m` : `${v}h`)}
              />
              <Tooltip content={<DurationTooltip />} cursor={{ fill: "rgba(255,255,255,0.03)" }} />
              <Bar dataKey="hours" radius={[4, 4, 2, 2]}>
                {dailyData.map((entry) => (
                  <Cell
                    key={entry.day}
                    fill={entry.hours === peakHours && peakHours > 0 ? "#dc2626" : "rgba(153, 27, 27, 0.42)"}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </>
      ),
    },
    {
      id: "chart-category",
      column: "right",
      padding: "24px",
      content: (() => {
        const sorted = [...catData].sort((a, b) => (b.seconds || 0) - (a.seconds || 0));
        const totalCatSec = sorted.reduce((acc, c) => acc + (c.seconds || 0), 0);
        const maxCatSec = sorted[0]?.seconds || 1;
        return (
          <>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 14 }}>
              <SectionLabel style={{ marginBottom: 0 }}>BY CATEGORY</SectionLabel>
              <span className="mono-num" style={{ fontSize: 11.5, color: "var(--text-muted)", fontWeight: 600 }}>
                {fmtDuration(totalCatSec)} total
              </span>
            </div>

            {sorted.length === 0 ? (
              <div style={{ fontSize: 12.5, color: "var(--text-muted)", padding: "18px 0", textAlign: "center" }}>
                No sessions logged yet.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
                {sorted.slice(0, 6).map((c, idx) => {
                  const pct = totalCatSec > 0 ? Math.round(((c.seconds || 0) / totalCatSec) * 100) : 0;
                  const barW = Math.max(4, Math.round(((c.seconds || 0) / maxCatSec) * 100));
                  const isTop = idx === 0;
                  return (
                    <div key={c.name} style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, minWidth: 0 }}>
                          <span
                            className="mono-num"
                            style={{
                              fontSize: 9.5,
                              fontWeight: 700,
                              padding: "1px 5px",
                              borderRadius: 4,
                              flexShrink: 0,
                              background: isTop ? "var(--red-deep)" : "rgba(255,255,255,0.05)",
                              border: isTop ? "1px solid var(--red-crimson)" : "1px solid rgba(255,255,255,0.08)",
                              color: isTop ? "var(--red-rose)" : "var(--text-muted)",
                            }}
                          >
                            0{idx + 1}
                          </span>
                          <span style={{
                            fontSize: 12.5,
                            fontWeight: isTop ? 700 : 500,
                            color: isTop ? "#ffffff" : "#e5e5e5",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                          }}>
                            {c.name}
                          </span>
                        </div>
                        <span className="mono-num" style={{ fontSize: 11.5, color: isTop ? "#ffffff" : "var(--text-secondary)", flexShrink: 0 }}>
                          {fmtDuration(c.seconds || 0)}
                          <span style={{ color: "var(--text-muted)", marginLeft: 6 }}>{pct}%</span>
                        </span>
                      </div>
                      <div style={{ height: 5, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                        <div style={{
                          width: `${barW}%`,
                          height: "100%",
                          borderRadius: 999,
                          background: RANK_BAR_FILLS[idx % RANK_BAR_FILLS.length],
                          transition: "width 0.45s cubic-bezier(0.22, 1, 0.36, 1)",
                        }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        );
      })(),
    },
    {
      id: "readiness",
      column: "right",
      padding: "24px",
      content: (
        <ReadinessSummaryCard
          dsaSolved={dsaSolved}
          githubCommits={githubCommits}
          missedDays={missedDays}
          missedCount={missedCount}
          readiness={readiness}
        />
      ),
    },
    {
      id: "recent-sessions",
      column: "right",
      padding: "24px",
      content: (
        <>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
            <SectionLabel style={{ marginBottom: 0 }}>RECENT SESSIONS</SectionLabel>
            {setView && (
              <button onClick={() => setView("timer")} className="dash-inline-link">
                Timer <ArrowRight size={11} />
              </button>
            )}
          </div>
          {recentEntries.length === 0 ? (
            <span style={{ fontSize: 13, color: "rgba(244, 244, 244,0.4)" }}>No sessions yet — start tracking in Timer.</span>
          ) : (
            <AnimatedList
              items={recentEntries}
              width="100%"
              maxHeight={248}
              gap={6}
              radius={12}
              animation="pop"
              stagger={0.025}
              animateOnce
              frame={false}
              theme="dark"
              renderItem={(e) => (
                <SessionRow e={e} categories={categories} projects={projects} deleteEntry={deleteEntry} />
              )}
            />
          )}
        </>
      ),
    },
  ];

  return (
    <div className="dash-container">
      {/* ── SINGLE UNIFIED MAGIC BENTO FIELD ACROSS ENTIRE DASHBOARD ────────── */}
      <MagicBento
        items={allBentoItems}
        columns={4}
        splitColumns
        autoHeight
        gap={18}
        radius={20}
        theme="dark"
        glowColor="#ffffff"
        enableBorderGlow
        enableSpotlight
        spotlightRadius={120}
        clickEffect={false}
        clickWaveDuration={1.75}
        intro
      />
    </div>
  );
}

// ─── HERO BANNER ──────────────────────────────────────────────────────────────

function HeroBanner({ mission, sessionsToday, currentCourse, currentProject, nextCertification, setView }) {
  const plan = getTodayPlan();
  const yp   = Math.round(yearProgress() * 100);

  return (
    <div className="dash-hero-grid">
      <div style={{ minWidth: 0 }}>
        <span style={{
          display: "inline-flex", alignItems: "center", gap: 6,
          fontSize: 10.5, fontWeight: 700, letterSpacing: "0.06em",
          color: "var(--red-rose)", background: "rgba(59, 10, 10, 0.5)",
          border: "1px solid rgba(153, 27, 27, 0.55)",
          padding: "4px 10px", borderRadius: 20, marginBottom: 12,
        }}>
          <Compass size={11} />
          {plan ? `DAY ${plan.day} OF 365 · ${yp}% YEAR` : "DEVTRACK"}
        </span>

        <h2 style={{ fontSize: 28, fontWeight: 700, color: "#f4f4f4", margin: "0 0 8px", lineHeight: 1.2 }}>
          {getGreeting()}.
        </h2>
        <p style={{ fontSize: 13.5, color: "rgba(244, 244, 244,0.62)", margin: "0 0 20px", lineHeight: 1.6 }}>
          {mission?.statement || "Become an AI / Software Engineer in ~1 year."} · {sessionsToday} session{sessionsToday === 1 ? "" : "s"} logged today
        </p>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 10 }}>
          <button onClick={() => setView?.("timer")} className="btn-accent">
            <Play size={13} fill="#111111" /> Start Timer
          </button>
          <button onClick={() => setView?.("today")} className="btn-surface">
            <CalendarDays size={13} /> Today's Plan
          </button>
        </div>
      </div>

      {/* Compact Focus Snapshot — only active, editable collections */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr", gap: 8 }}>
        <FocusStrip
          label="CURRENT COURSE"
          value={currentCourse?.item || "Not set"}
          sub={currentCourse?.status}
          onClick={() => setView?.("roadmap")}
        />
        <FocusStrip
          label="TOP PROJECT"
          value={currentProject?.name || "Not set"}
          sub={currentProject?.seconds ? `${fmtDuration(currentProject.seconds)} logged` : undefined}
          onClick={() => setView?.("projects")}
        />
        <FocusStrip
          label="NEXT CERTIFICATION"
          value={nextCertification?.certificate || "None queued"}
          sub={nextCertification?.provider}
          onClick={() => setView?.("certifications")}
        />
      </div>
    </div>
  );
}

function FocusStrip({ label, value, sub, onClick }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%", textAlign: "left", cursor: "pointer", fontFamily: "inherit",
        display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
        background: "rgba(255,255,255,0.032)",
        border: "1px solid transparent",
        borderRadius: 12, padding: "12px 16px",
        transition: "border-color 0.15s ease, background 0.15s ease",
      }}
    >
      <div style={{ minWidth: 0 }}>
        <div style={{ fontSize: 10.5, fontWeight: 700, letterSpacing: "0.08em", color: "#727272", marginBottom: 3 }}>
          {label}
        </div>
        <div style={{ fontSize: 13.5, fontWeight: 700, color: "#fff", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {value}
        </div>
      </div>
      {sub && (
        <span style={{ fontSize: 11.5, color: "#a1a1a1", flexShrink: 0, whiteSpace: "nowrap" }}>
          {sub}
        </span>
      )}
    </button>
  );
}

// ─── KPI CARD ─────────────────────────────────────────────────────────────────

function KpiCard({ icon: Icon, color, badge, badgeColor, badgeAlert = false, value, label, sub, pct = 0 }) {
  const pillColor = badgeColor || color;
  return (
    <div style={{
      position: "relative",
      display: "flex",
      flexDirection: "column",
      gap: 14,
      flex: 1,
    }}>
      <div
        aria-hidden="true"
        style={{
          position: "absolute",
          top: -20,
          left: "18%",
          right: "18%",
          height: 1,
          background: "linear-gradient(90deg, transparent, rgba(153, 27, 27, 0.65), transparent)",
          pointerEvents: "none",
        }}
      />
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <div style={{
          width: 34, height: 34, borderRadius: 10,
          background: "rgba(255,255,255,0.05)",
          border: "1px solid rgba(127, 29, 29, 0.32)",
          boxShadow: "inset 0 1px 0 rgba(255,255,255,0.08)",
          display: "flex", alignItems: "center", justifyContent: "center",
        }}>
          <Icon size={16} color={color} />
        </div>
        {badge && (
          <span style={{
            fontSize: 10.5, fontWeight: 700,
            color: pillColor,
            background: badgeAlert ? "var(--red-deep)" : "rgba(255,255,255,0.06)",
            border: badgeAlert ? "1px solid var(--red-crimson)" : "1px solid rgba(255,255,255,0.09)",
            padding: "2px 9px", borderRadius: 999,
            whiteSpace: "nowrap",
          }}>
            {badge}
          </span>
        )}
      </div>

      <div>
        <div className="mono-num" style={{ fontSize: 27, fontWeight: 700, color: "#f4f4f4", lineHeight: 1.1 }}>{value}</div>
        <div style={{ fontSize: 11, fontWeight: 700, color: "rgba(244, 244, 244,0.58)", letterSpacing: "0.06em", marginTop: 6 }}>{label}</div>
        {sub && <div style={{ fontSize: 12, color: "rgba(244, 244, 244,0.4)", marginTop: 3 }}>{sub}</div>}
      </div>

      <div style={{ height: 4, borderRadius: 4, background: "rgba(255,255,255,0.07)", overflow: "hidden", marginTop: "auto" }}>
        <div style={{
          width: `${Math.min(100, Math.max(0, pct))}%`,
          height: "100%",
          background: "linear-gradient(90deg, var(--red-deep), var(--red-oxblood), var(--red-core), var(--red-bright))",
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
        display: "flex", alignItems: "center", gap: 12, width: "100%", minWidth: 0,
      }}
    >
      <div style={{ width: 8, height: 8, borderRadius: "50%", background: "#a2a2a2", flexShrink: 0 }} />
      <span style={{ fontSize: 13.5, color: "#f4f4f4", fontWeight: 500, flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
        {cat?.name || "Unknown"}
      </span>
      {proj && (
        <span style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, background: "rgba(255,255,255,0.08)", color: "#d4d4d4", fontWeight: 600, flexShrink: 0 }}>
          {proj.name}
        </span>
      )}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 1, flexShrink: 0 }}>
        <span className="mono-num" style={{ fontSize: 11.5, color: "rgba(244, 244, 244,0.62)" }}>{e.date}</span>
        {addedAt && <span className="mono-num" style={{ fontSize: 10.5, color: "rgba(244, 244, 244,0.4)", fontWeight: 600 }}>{addedAt}</span>}
      </div>
      <span className="mono-num" style={{ fontSize: 13.5, fontWeight: 700, color: "#f4f4f4", minWidth: 56, textAlign: "right", flexShrink: 0 }}>
        {fmtDuration(e.duration)}
      </span>

      {hovered && !confirming && (
        <button
          onClick={(ev) => { ev.stopPropagation(); setConfirming(true); }}
          title="Delete session"
          style={{
            background: "transparent", border: "none", cursor: "pointer",
            color: "rgba(244, 244, 244,0.5)", padding: "2px 4px", borderRadius: 4,
            display: "flex", alignItems: "center", flexShrink: 0,
          }}
        >
          <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} />
        </button>
      )}

      {confirming && (
        <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }} onClick={(ev) => ev.stopPropagation()}>
          <span style={{ fontSize: 10, color: "#d4d4d4", fontWeight: 700 }}>DELETE?</span>
          <button
            onClick={(ev) => { ev.stopPropagation(); deleteEntry?.(e.id); }}
            style={{ fontSize: 10, fontWeight: 700, fontFamily: "inherit", padding: "2px 7px", borderRadius: 4, border: "1px solid rgba(244, 244, 244,0.4)", background: "rgba(244, 244, 244,0.12)", color: "#d4d4d4", cursor: "pointer" }}
          >
            YES
          </button>
          <button
            onClick={(ev) => { ev.stopPropagation(); setConfirming(false); }}
            style={{ fontSize: 10, fontWeight: 700, fontFamily: "inherit", padding: "2px 7px", borderRadius: 4, border: "1px solid rgba(255,255,255,0.15)", background: "rgba(255,255,255,0.06)", color: "#d4d4d4", cursor: "pointer" }}
          >
            NO
          </button>
        </div>
      )}
    </div>
  );
}

function SectionLabel({ children, style = {} }) {
  return <div className="section-label" style={style}>{children}</div>;
}

// ─── COMPACT TODAY'S 4-TRACK PLAN ─────────────────────────────────────────────

function DailyPlanStrip({ markDayComplete, isDayComplete, toggleTrackComplete, isTrackComplete, setView }) {
  const plan = getTodayPlan();
  const done = plan && isDayComplete ? isDayComplete(plan.day) : false;

  if (!plan) return null;

  const dsaResolved = (plan.dsaTopic || []).map(classifyDsaTopic).filter(Boolean);
  const tracks = [
    { key: "t1", icon: <HugeiconsIcon icon={BookOpen01Icon} size={14} color="#d4d4d4" strokeWidth={1.8} />, label: "LEARN",    content: trackContent(plan, "t1"), color: "#d4d4d4", time: plan.dayType === "sunday" ? "90m" : "60m" },
    { key: "t2", icon: <HugeiconsIcon icon={SourceCodeIcon} size={14} color="#f4f4f4" strokeWidth={1.8} />, label: "PRACTICE", content: trackContent(plan, "t2"), color: "#f4f4f4", time: plan.dayType === "sunday" ? "75m" : "45m" },
    {
      key: "t3", icon: <HugeiconsIcon icon={Brain02Icon} size={14} color="#e4e4e4" strokeWidth={1.8} />, label: "DSA", content: trackContent(plan, "t3"), color: "#e4e4e4",
      time: plan.dayType === "sunday" ? "75m" : "45m",
      badge: dsaResolved[0] && (
        <span style={{
          fontSize: 8.5, fontWeight: 700, padding: "1px 5px", borderRadius: 3,
          color: "#d4d4d4",
          background: "rgba(255,255,255,0.08)",
        }}>
          {dsaResolved[0].difficulty}
        </span>
      ),
    },
    { key: "t4", icon: <HugeiconsIcon icon={Wrench01Icon} size={14} color="#a2a2a2" strokeWidth={1.8} />, label: "PROJECT", content: trackContent(plan, "t4"), color: "#a2a2a2", time: plan.dayType === "sunday" ? "60m" : "30m" },
  ];

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 10, flexWrap: "wrap" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
          <CalendarDays size={15} color="#f4f4f4" />
          <span style={{ fontSize: 12, fontWeight: 700, color: "rgba(244, 244, 244,0.62)", letterSpacing: "0.06em" }}>
            TODAY'S PLAN
          </span>
          <span style={{
            fontSize: 10, fontWeight: 700, padding: "2px 8px", borderRadius: 6,
            background: "rgba(244, 244, 244,0.08)",
            color: "#d4d4d4",
          }}>
            {plan.dayType === "sunday" ? "DEEP WORK · 5h" : "STUDY DAY · 3h"}
          </span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {setView && (
            <button onClick={() => setView("today")} className="dash-inline-link">
              Full plan <ArrowRight size={11} />
            </button>
          )}
          {!done ? (
            <button onClick={() => markDayComplete?.(plan.day)} className="btn-accent-soft">
              <HugeiconsIcon icon={CheckmarkCircle02Icon} size={14} strokeWidth={2} /> Mark Done
            </button>
          ) : (
            <div style={{ display: "flex", alignItems: "center", gap: 5, color: "#f4f4f4", fontSize: 12, fontWeight: 700 }}>
              <Trophy size={13} /> Complete
            </div>
          )}
        </div>
      </div>

      <div style={{ fontSize: 16, fontWeight: 700, color: "#f4f4f4", marginBottom: 14 }}>
        {plan.focus}
      </div>

      <div className="dash-tracks-grid" style={{ marginBottom: (plan.dsaTarget != null || joinField(plan.certification)) ? 12 : 0 }}>
        {tracks.map(({ key, ...t }) => (
          <TrackMini
            key={key}
            {...t}
            done={isTrackComplete ? isTrackComplete(plan.day, key) : false}
            onToggle={() => toggleTrackComplete?.(plan.day, key)}
          />
        ))}
      </div>

      {(plan.dsaTarget != null || joinField(plan.certification)) && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {plan.dsaTarget != null && (
            <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 700, color: "#e4e4e4", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "5px 10px" }}>
              <Target size={12} /> {plan.dsaTarget} DSA today ({plan.dsaRunningTotal}/{plan.dsaYearTotal ?? DSA_YEAR_TARGET})
            </span>
          )}
          {joinField(plan.certification) && (
            <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5, fontWeight: 700, color: "#d4d4d4", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8, padding: "5px 10px" }}>
              <Award size={12} /> {joinField(plan.certification)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

function TrackMini({ icon, label, content, color, time, done, onToggle, badge }) {
  return (
    <div
      onClick={onToggle}
      style={{
        borderRadius: 12, padding: "15px 16px", cursor: "pointer",
        background: done ? `${color}0D` : "rgba(255,255,255,0.028)",
        border: `1px solid ${done ? color + "40" : "transparent"}`,
        transition: "all 0.15s",
        display: "flex", flexDirection: "column", justifyContent: "space-between",
      }}
    >
      <div>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 6 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
            {icon}
            <span style={{ fontSize: 9, fontWeight: 700, color: "#727272", letterSpacing: "0.05em" }}>{label}</span>
          </div>
          {done ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} color={color} strokeWidth={2} /> : <HugeiconsIcon icon={CircleIcon} size={16} color="#3f3f3f" strokeWidth={1.8} />}
        </div>
        <div style={{
          fontSize: 13.5, color: done ? "#727272" : "#d4d4d4", lineHeight: 1.55,
          textDecoration: done ? "line-through" : "none", marginBottom: 10,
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
  { key: "t1", label: "Learn",    icon: <HugeiconsIcon icon={BookOpen01Icon} size={13} strokeWidth={1.8} />, color: "#d4d4d4" },
  { key: "t2", label: "Practice", icon: <HugeiconsIcon icon={SourceCodeIcon} size={13} strokeWidth={1.8} />, color: "#f4f4f4" },
  { key: "t3", label: "DSA",      icon: <HugeiconsIcon icon={Brain02Icon}    size={13} strokeWidth={1.8} />, color: "#e4e4e4" },
  { key: "t4", label: "Project",  icon: <HugeiconsIcon icon={Wrench01Icon}   size={13} strokeWidth={1.8} />, color: "#a2a2a2" },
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
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <HugeiconsIcon icon={CheckListIcon} size={17} color="#f4f4f4" strokeWidth={1.8} />
          <span style={{ fontSize: 12, fontWeight: 700, color: "rgba(244, 244, 244,0.62)", letterSpacing: "0.06em" }}>TASK CLIPBOARD</span>
        </div>

        <div style={{ display: "flex", gap: 6 }}>
          <button onClick={() => { setTab("missed"); setLimit(PAGE_SIZE); }} style={clipTabBtn(tab === "missed", "#ef4444")}>
            Catch up ({missedTotal})
          </button>
          <button onClick={() => { setTab("upcoming"); setLimit(PAGE_SIZE); }} style={clipTabBtn(tab === "upcoming", "#f4f4f4")}>
            Upcoming ({upcomingTotal})
          </button>
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", marginBottom: 12 }}>
        <div className="search-box" style={{ flex: "1 1 180px" }}>
          <HugeiconsIcon icon={Search01Icon} size={14} color="#727272" strokeWidth={1.8} />
          <input
            value={query}
            onChange={(e) => { setQuery(e.target.value); setLimit(PAGE_SIZE); }}
            placeholder="Search a task or day..."
          />
          {query && (
            <button className="btn-icon-ghost" onClick={() => setQuery("")}>
              <HugeiconsIcon icon={Cancel01Icon} size={13} strokeWidth={2} />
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

      {visible.length === 0 ? (
        <div style={{ fontSize: 12.5, color: "rgba(244, 244, 244,0.45)", padding: "18px 4px", textAlign: "center" }}>
          {tab === "missed" ? "No missed tasks matching this filter — nice." : "No upcoming tasks matching this filter."}
        </div>
      ) : (
        <AnimatedList
          items={visible.map((task) => ({ ...task, id: `${task.day}-${task.key}` }))}
          width="100%"
          maxHeight={470}
          gap={7}
          radius={12}
          animation="pop"
          stagger={0.02}
          animateOnce
          frame={false}
          theme="dark"
          onItemSelect={(task) => toggleTrackComplete?.(task.day, task.key)}
          renderItem={(task) => (
            <ClipboardTaskRow
              task={task}
              done={done(task.day, task.key)}
              onToggle={() => toggleTrackComplete?.(task.day, task.key)}
            />
          )}
        />
      )}

      {filtered.length > limit && (
        <button
          onClick={() => setLimit((l) => l + PAGE_SIZE)}
          style={{ ...pillBtn("#f4f4f4"), marginTop: 10, width: "100%", justifyContent: "center" }}
        >
          Show {Math.min(PAGE_SIZE, filtered.length - limit)} more
        </button>
      )}
    </div>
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
      title={done ? "Mark this task incomplete" : "Mark this task complete"}
      style={{ display: "flex", alignItems: "flex-start", gap: 12, width: "100%", minWidth: 0 }}
    >
      <button
        onClick={(e) => { e.stopPropagation(); onToggle?.(); }}
        style={{ background: "none", border: "none", cursor: "pointer", padding: 0, marginTop: 2, display: "flex", flexShrink: 0 }}
      >
        {done ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} color="#f4f4f4" strokeWidth={2} /> : <HugeiconsIcon icon={CircleIcon} size={17} color="#535353" strokeWidth={1.8} />}
      </button>
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap", marginBottom: 3 }}>
          <span className="mono-num" style={{ fontSize: 11.5, fontWeight: 700, color: "rgba(244, 244, 244,0.65)" }}>Day {task.day}</span>
          <span className="mono-num" style={{ fontSize: 11.5, color: "rgba(244, 244, 244,0.42)" }}>{dateLabel}</span>
          <span style={{
            fontSize: 10, fontWeight: 700, color: task.color, background: `${task.color}1A`,
            padding: "2px 7px", borderRadius: 4, letterSpacing: "0.04em",
          }}>
            {task.type.toUpperCase()}
          </span>
        </div>
        <div style={{
          fontSize: 13.5, color: done ? "rgba(244, 244, 244,0.42)" : "#f4f4f4", lineHeight: 1.5,
          textDecoration: done ? "line-through" : "none",
        }}>
          {task.content}
        </div>
      </div>
    </div>
  );
}

// ─── LAST 7 DAYS (NO DUPLICATE "NEXT 3 DAYS") ─────────────────────────────────

function LastSevenDaysCard({ engineState = {}, setView }) {
  const start = new Date(getPlanStartDate() + "T00:00:00");
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const dayNum = Math.floor((d - start) / 86400000) + 1;
    const done   = !!(engineState.completedDays || {})[dayNum];
    days.push({ dayNum, key: `${i}-${dayNum}`, date: d, done, label: d.toLocaleDateString(undefined, { weekday: "short" }) });
  }

  return (
    <div>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <SectionLabel style={{ marginBottom: 0 }}>LAST 7 DAYS</SectionLabel>
        {setView && (
          <button onClick={() => setView("allDays")} className="dash-inline-link">
            All Days <ArrowRight size={11} />
          </button>
        )}
      </div>

      <div style={{ display: "flex", gap: 6 }}>
        {days.map((d) => (
          <div key={d.key} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 10.5, color: "rgba(244, 244, 244,0.5)", fontWeight: 700 }}>{d.label.toUpperCase()}</span>
            <div style={{
              width: 36, height: 36, borderRadius: "50%",
              display: "flex", alignItems: "center", justifyContent: "center",
              background: d.done ? "rgba(244, 244, 244,0.14)" : "rgba(255,255,255,0.03)",
              border: `1px solid ${d.done ? "rgba(244, 244, 244,0.35)" : "rgba(255,255,255,0.07)"}`,
            }}>
              {d.done
                ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={16} color="#f4f4f4" strokeWidth={2} />
                : <span className="mono-num" style={{ fontSize: 11.5, color: "rgba(244, 244, 244,0.55)" }}>{d.date.getDate()}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── READINESS SUMMARY (NO DUPLICATE DAYS DONE / MISSED STATS) ────────────────

function ReadinessSummaryCard({ dsaSolved, githubCommits, missedDays, missedCount, readiness }) {
  const TRACK_COLORS = {
    fullstack: "#f4f4f4", dsa: "#d4d4d4", coreCS: "#a2a2a2", aiml: "#727272", placement: "#e4e4e4",
  };
  const TRACK_LABELS = {
    fullstack: "Full Stack", dsa: "DSA", coreCS: "Core CS", aiml: "AI/ML", placement: "Placement",
  };

  return (
    <div>
      <SectionLabel>READINESS &amp; OUTPUT</SectionLabel>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
        <BigStat value={<CountUp to={dsaSolved} duration={900} />}     label="DSA SOLVED" sub={`/ ${DSA_YEAR_TARGET}`} color="#ffffff" />
        <BigStat value={<CountUp to={githubCommits} duration={900} />} label="COMMITS"    sub="logged total"           color="#ffffff" />
      </div>

      {missedCount > 0 && (
        <div style={{
          display: "flex", flexDirection: "column", gap: 4,
          padding: "12px 14px", marginBottom: 16, borderRadius: 10,
          background: "linear-gradient(135deg, rgba(69, 10, 10, 0.45), rgba(127, 29, 29, 0.2))",
          border: "1px solid rgba(153, 27, 27, 0.5)",
        }}>
          <span style={{ fontSize: 12.5, fontWeight: 700, color: "var(--red-rose)" }}>
            {missedCount} day{missedCount > 1 ? "s" : ""} to catch up — take it at your pace
          </span>
          <span style={{ fontSize: 11.5, color: "rgba(244, 244, 244,0.55)" }}>
            {missedDays.slice(0, 5).map((d) => `Day ${d.day}`).join(", ")}
            {missedDays.length > 5 ? `, +${missedDays.length - 5} more` : ""}
          </span>
        </div>
      )}

      {readiness && (
        <div style={{ display: "flex", flexDirection: "column", gap: 11 }}>
          {Object.entries(TRACK_LABELS).map(([key, label]) => {
            const pct = readiness.byTrack?.[key] || 0;
            return (
              <div key={key}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                  <span style={{ fontSize: 12, color: "rgba(244, 244, 244,0.75)" }}>{label}</span>
                  <span className="mono-num" style={{ fontSize: 12, fontWeight: 700, color: TRACK_COLORS[key] }}>{pct}%</span>
                </div>
                <div style={{ height: 6, borderRadius: 4, background: "rgba(255,255,255,0.07)", overflow: "hidden" }}>
                  <div style={{ width: `${pct}%`, height: "100%", background: TRACK_COLORS[key], borderRadius: 4, transition: "width 0.5s" }} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function BigStat({ value, label, sub, color }) {
  return (
    <div style={{
      position: "relative",
      textAlign: "center", padding: "14px 10px", borderRadius: 10,
      background: "rgba(255,255,255,0.03)", border: "1px solid rgba(127, 29, 29, 0.25)",
      overflow: "hidden",
    }}>
      <div
        aria-hidden="true"
        style={{
          position: "absolute", top: 0, left: "20%", right: "20%", height: 1,
          background: "linear-gradient(90deg, transparent, rgba(220, 38, 38, 0.7), transparent)",
        }}
      />
      <div className="mono-num" style={{ fontSize: 25, fontWeight: 700, color }}>{value}</div>
      <div style={{ fontSize: 11, fontWeight: 700, color: "#a1a1a1", letterSpacing: "0.06em", marginTop: 4 }}>{label}</div>
      <div style={{ fontSize: 11.5, color: "#727272", marginTop: 2 }}>{sub}</div>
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
  color: active ? color : "#a1a1a1",
  borderRadius: 8, padding: "6px 11px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
});

const clipTypePill = (active, color) => ({
  display: "flex", alignItems: "center", gap: 5,
  background: active ? `${color}1A` : "rgba(255,255,255,0.03)",
  border: active ? `1px solid ${color}55` : "1px solid rgba(255,255,255,0.08)",
  color: active ? color : "#727272",
  borderRadius: 8, padding: "5px 9px", fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit",
});
