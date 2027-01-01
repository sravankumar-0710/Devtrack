import { useState, useMemo } from "react";
import { Map as MapIcon, CheckCircle2, Circle, ChevronDown, ChevronRight, ArrowRight, BookOpen, Code2, Brain, Wrench } from "lucide-react";
import { Card, SectionTitle, ProgressBar } from "../components/UI";
import { RecordManager } from "../components/RecordManager";
import { ROADMAP_FIELDS, CAREER_LEVELS } from "../data/consistencyConstants";
import { PLAN_365, VOLUME_TITLES, getTodayPlan, joinField } from "../data/curriculum365";

const TABS = ["365-Day Plan", "Learning Roadmap", "Career Campaign"];
const TRACK_META = [
  { key: "t1", field: "learn",    label: "Learn",    color: "#d4d4d4", icon: BookOpen },
  { key: "t2", field: "practice", label: "Practice", color: "#f4f4f4", icon: Code2 },
  { key: "t3", field: "dsaTopic", label: "DSA",      color: "#e4e4e4", icon: Brain },
  { key: "t4", field: "project",  label: "Project",  color: "#a2a2a2", icon: Wrench },
];

export function RoadmapView({
  setView,
  roadmapItems = [],
  certifications = [],
  addItem,
  updateItem,
  deleteItem,
  engineState = {},
  isTrackComplete,
  toggleTrackComplete,
}) {
  const [tab, setTab] = useState(TABS[0]);
  const [openVol, setOpenVol] = useState(() => {
    const p = getTodayPlan();
    return p?.volume || 1;
  });
  const [openWeek, setOpenWeek] = useState(null);

  const safeRoadmap = Array.isArray(roadmapItems) ? roadmapItems : [];
  const safeCerts = Array.isArray(certifications) ? certifications : [];
  const completedDaysMap = engineState?.completedDays || {};
  const totalDaysDone = PLAN_365.filter((d) => completedDaysMap[d.day]).length;
  const planPct = PLAN_365.length ? Math.round((totalDaysDone / PLAN_365.length) * 100) : 0;

  const completed = safeRoadmap.filter((r) => r.status === "Completed").length;
  const overallPct = safeRoadmap.length ? Math.round((completed / safeRoadmap.length) * 100) : 0;

  const reachedLevels = estimateLevelsReached(safeRoadmap, safeCerts, planPct);
  const careerPct = CAREER_LEVELS.length ? Math.round((reachedLevels / CAREER_LEVELS.length) * 100) : 0;

  const currentPlan = getTodayPlan();
  const volumeStages = useMemo(() => (
    Object.entries(VOLUME_TITLES).map(([vol, title]) => {
      const volNum = Number(vol);
      const days = PLAN_365.filter((d) => d.volume === volNum);
      const done = days.filter((d) => completedDaysMap[d.day]).length;

      // Group this volume's days by week so expanding shows real week-by-week progress
      const weekMap = new Map();
      days.forEach((d) => {
        if (!weekMap.has(d.week)) weekMap.set(d.week, { week: d.week, title: d.weekTitle, days: [] });
        weekMap.get(d.week).days.push(d);
      });
      const weeks = [...weekMap.values()].map((w) => {
        const wDone = w.days.filter((d) => completedDaysMap[d.day]).length;
        return {
          ...w,
          done: wDone,
          total: w.days.length,
          pct: w.days.length ? Math.round((wDone / w.days.length) * 100) : 0,
          firstDay: w.days[0]?.day,
          lastDay: w.days[w.days.length - 1]?.day,
        };
      });

      return {
        volume: volNum,
        title,
        done,
        total: days.length,
        pct: days.length ? Math.round((done / days.length) * 100) : 0,
        isCurrent: currentPlan?.volume === volNum,
        firstDay: days[0]?.day,
        lastDay: days[days.length - 1]?.day,
        weeks,
      };
    })
  ), [completedDaysMap, currentPlan?.volume]);

  // Keep the header progress bar synced with the currently active tab
  const headerMeta = tab === "365-Day Plan"
    ? { pct: planPct, text: `${planPct}% of 365-day plan complete · ${totalDaysDone}/${PLAN_365.length} days` }
    : tab === "Learning Roadmap"
      ? { pct: overallPct, text: `${overallPct}% of roadmap complete · ${completed}/${safeRoadmap.length} items` }
      : { pct: careerPct, text: `${careerPct}% of career campaign reached · ${reachedLevels}/${CAREER_LEVELS.length} levels` };

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "28px 24px 60px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 4 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <MapIcon size={18} color="#f4f4f4" />
          <h1 style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: 0 }}>Learning Roadmap</h1>
        </div>
        {setView && (
          <button
            onClick={() => setView("allDays")}
            className="dash-inline-link"
            style={{ fontSize: 11, color: "#f4f4f4" }}
          >
            Open All Days <ArrowRight size={12} />
          </button>
        )}
      </div>

      <SectionTitle>{headerMeta.text}</SectionTitle>

      <Card style={{ marginBottom: 18 }}>
        <ProgressBar pct={headerMeta.pct} color="#f4f4f4" height={8} />
      </Card>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 6, marginBottom: 16, flexWrap: "wrap" }}>
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            style={{
              padding: "7px 14px", borderRadius: 8, cursor: "pointer",
              fontSize: 12, fontFamily: "inherit", fontWeight: 600,
              border: `1px solid ${tab === t ? "rgba(173, 173, 173,0.35)" : "rgba(255,255,255,0.08)"}`,
              background: tab === t ? "rgba(173, 173, 173,0.14)" : "rgba(255,255,255,0.03)",
              color: tab === t ? "#f4f4f4" : "#a2a2a2",
              transition: "all 0.15s ease",
            }}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === "365-Day Plan" && (
        <Card>
          <h3 style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 4 }}>
            The 7-Volume Curriculum
          </h3>
          <div style={{ fontSize: 11, color: "#727272", marginBottom: 16 }}>
            Click any volume to inspect its week-by-week completion progress from your daily plan.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {volumeStages.map((v) => {
              const doneAll = v.total > 0 && v.done === v.total;
              const isOpen = openVol === v.volume;
              return (
                <div
                  key={v.volume}
                  style={{
                    borderRadius: 10,
                    overflow: "hidden",
                    background: v.isCurrent ? "rgba(244, 244, 244,0.06)" : "rgba(255,255,255,0.02)",
                    border: `1px solid ${v.isCurrent ? "rgba(244, 244, 244,0.3)" : "rgba(255,255,255,0.06)"}`,
                    transition: "border-color 0.2s ease, background 0.2s ease",
                  }}
                >
                  <button
                    onClick={() => setOpenVol(isOpen ? null : v.volume)}
                    style={{
                      width: "100%", padding: "14px 16px", background: "none", border: "none",
                      cursor: "pointer", fontFamily: "inherit", textAlign: "left",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
                      {isOpen
                        ? <ChevronDown size={14} color="#a2a2a2" />
                        : <ChevronRight size={14} color="#727272" />}
                      {doneAll
                        ? <CheckCircle2 size={15} color="#f4f4f4" />
                        : <Circle size={15} color={v.isCurrent ? "#f4f4f4" : "#535353"} />}
                      <span style={{ fontSize: 13, fontWeight: 700, color: "#f4f4f4" }}>
                        Volume {v.volume} — {v.title}
                      </span>
                      {v.isCurrent && (
                        <span style={{ fontSize: 9, fontWeight: 700, color: "#f4f4f4", background: "rgba(244, 244, 244,0.12)", padding: "2px 6px", borderRadius: 4 }}>
                          IN PROGRESS
                        </span>
                      )}
                      <span style={{ fontSize: 11, color: "#727272", marginLeft: "auto" }}>
                        Days {v.firstDay}–{v.lastDay} · {v.done}/{v.total} ({v.pct}%)
                      </span>
                    </div>
                    <ProgressBar pct={v.pct} color="#f4f4f4" height={6} />
                  </button>

                  {isOpen && (
                    <div className="planner-detail-expand" style={{ padding: "0 16px 14px", borderTop: "1px solid rgba(255,255,255,0.05)" }}>
                      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8, marginTop: 12 }}>
                        {v.weeks.map((w) => {
                          const weekActive = openWeek === w.week;
                          return (
                            <button
                              key={w.week}
                              type="button"
                              onClick={() => setOpenWeek(weekActive ? null : w.week)}
                              style={{
                                textAlign: "left", cursor: "pointer", fontFamily: "inherit",
                                padding: "10px 12px", borderRadius: 8,
                                background: weekActive ? "rgba(244, 244, 244,0.08)" : "rgba(255,255,255,0.025)",
                                border: `1px solid ${weekActive ? "rgba(244, 244, 244,0.38)" : "rgba(255,255,255,0.05)"}`,
                                transition: "all 0.15s ease",
                              }}
                            >
                              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: 4 }}>
                                <span style={{ fontSize: 10, fontWeight: 700, color: w.done === w.total ? "#f4f4f4" : "#a2a2a2" }}>
                                  Week {w.week} {weekActive ? "▾" : "▸"}
                                </span>
                                <span style={{ fontSize: 10, color: "#727272" }}>
                                  {w.done}/{w.total}
                                </span>
                              </div>
                              <div style={{ fontSize: 11, color: "#e4e4e4", marginBottom: 6, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                {w.title}
                              </div>
                              <ProgressBar pct={w.pct} color={w.done === w.total ? "#f4f4f4" : "#d4d4d4"} height={4} />
                            </button>
                          );
                        })}
                      </div>

                      {/* Expanded Week Subtasks (4 tracks per day) */}
                      {v.weeks.filter((w) => w.week === openWeek).map((w) => (
                        <div
                          key={w.week}
                          className="planner-detail-expand"
                          style={{
                            marginTop: 14, padding: "14px 16px", borderRadius: 10,
                            background: "rgba(255,255,255,0.02)",
                            border: "1px solid rgba(244, 244, 244,0.22)",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12, gap: 8, flexWrap: "wrap" }}>
                            <div>
                              <div style={{ fontSize: 12, fontWeight: 700, color: "#f4f4f4" }}>
                                Week {w.week} — {w.title}
                              </div>
                              <div style={{ fontSize: 10, color: "#727272", marginTop: 2 }}>
                                Days {w.firstDay}–{w.lastDay} · 4 subtasks per day (click any to toggle)
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOpenWeek(null)}
                              className="btn-icon-ghost"
                              style={{ fontSize: 11, padding: "4px 8px" }}
                            >
                              Close
                            </button>
                          </div>

                          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {w.days.map((d) => (
                              <div
                                key={d.day}
                                style={{
                                  padding: "10px 12px", borderRadius: 8,
                                  background: "rgba(255,255,255,0.02)",
                                  border: "1px solid rgba(255,255,255,0.06)",
                                }}
                              >
                                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8, flexWrap: "wrap" }}>
                                  <span style={{ fontSize: 11, fontWeight: 700, color: "#fff" }}>Day {d.day}</span>
                                  <span style={{ fontSize: 11, color: "#a2a2a2" }}>{d.focus}</span>
                                </div>
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 7 }}>
                                  {TRACK_META.map((t) => {
                                    const Icon = t.icon;
                                    const tDone = isTrackComplete ? isTrackComplete(d.day, t.key) : false;
                                    const text = joinField(d[t.field]);
                                    if (!text) return null;
                                    return (
                                      <button
                                        key={t.key}
                                        type="button"
                                        onClick={() => toggleTrackComplete?.(d.day, t.key)}
                                        style={{
                                          display: "flex", alignItems: "flex-start", gap: 7, textAlign: "left",
                                          padding: "7px 9px", borderRadius: 7, cursor: "pointer", fontFamily: "inherit",
                                          background: tDone ? "rgba(244, 244, 244,0.07)" : "rgba(255,255,255,0.02)",
                                          border: `1px solid ${tDone ? "rgba(244, 244, 244,0.28)" : "rgba(255,255,255,0.06)"}`,
                                        }}
                                      >
                                        {tDone
                                          ? <CheckCircle2 size={13} color="#f4f4f4" style={{ flexShrink: 0, marginTop: 1 }} />
                                          : <Circle size={13} color="#535353" style={{ flexShrink: 0, marginTop: 1 }} />}
                                        <div style={{ minWidth: 0 }}>
                                          <div style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 8.5, fontWeight: 700, color: t.color }}>
                                            <Icon size={9} /> {t.label.toUpperCase()}
                                          </div>
                                          <div style={{
                                            fontSize: 11, color: tDone ? "#727272" : "#e4e4e4", marginTop: 2, lineHeight: 1.35,
                                            textDecoration: tDone ? "line-through" : "none",
                                          }}>
                                            {text.replace(/`/g, "")}
                                          </div>
                                        </div>
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {tab === "Learning Roadmap" && (
        <RecordManager
          title="Learning Roadmap"
          fields={ROADMAP_FIELDS}
          items={safeRoadmap}
          accent="#f4f4f4"
          onAdd={(item) => addItem?.("roadmapItems", item)}
          onDelete={(id) => deleteItem?.("roadmapItems", id)}
          onUpdate={(id, patch) => updateItem?.("roadmapItems", id, patch)}
        />
      )}

      {tab === "Career Campaign" && (
        <Card>
          <h3 style={{ fontSize: 13, fontWeight: 700, color: "#fff", marginBottom: 4 }}>
            15-Level Career Campaign
          </h3>
          <div style={{ fontSize: 11, color: "#727272", marginBottom: 14 }}>
            Tracks progress from completed roadmap items, certifications, and your 365-day plan.
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {CAREER_LEVELS.map((level, i) => {
              const reached = i < reachedLevels;
              return (
                <div
                  key={level}
                  style={{
                    display: "flex", alignItems: "center", gap: 10,
                    padding: "10px 12px", borderRadius: 8,
                    background: reached ? "rgba(173, 173, 173,0.08)" : "rgba(255,255,255,0.02)",
                    border: `1px solid ${reached ? "rgba(173, 173, 173,0.25)" : "rgba(255,255,255,0.05)"}`,
                  }}
                >
                  {reached ? <CheckCircle2 size={15} color="#f4f4f4" /> : <Circle size={15} color="#535353" />}
                  <span style={{ fontSize: 12, color: reached ? "#f4f4f4" : "#727272", fontWeight: reached ? 600 : 400 }}>
                    {level}
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      )}
    </div>
  );
}

// Estimate reached career levels from completed roadmap items, certifications, and plan progress.
function estimateLevelsReached(roadmapItems, certifications, planPct) {
  const doneRoadmap = roadmapItems.filter((r) => r.status === "Completed").length;
  const doneCerts = certifications.filter((c) => c.status === "Completed").length;
  const fromPlan = Math.floor((planPct / 100) * CAREER_LEVELS.length);
  return Math.min(CAREER_LEVELS.length, Math.max(doneRoadmap + doneCerts, fromPlan));
}
