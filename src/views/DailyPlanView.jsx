import { useState } from "react";
import {
  BookOpen, Code2, Brain, Wrench, Flame, Sun, Moon, Sunrise,
  Trophy, CheckCircle2, Circle, CalendarDays, Quote, Sparkles,
  Github, Gauge, Plus, Award, Target as TargetIcon, ListChecks,
  ExternalLink, RotateCcw, Gift, ArrowRight,
} from "lucide-react";
import { Card } from "../components/Card";
import { ReadinessPanel } from "../components/ReadinessPanel";
import { getTodayPlan, yearProgress, getPlanStartDate, joinField, stageLabel, DSA_YEAR_TARGET } from "../data/curriculum365";
import { classifyDsaTopic } from "../data/dsaTopicGuide";
import { QUOTES } from "../data/consistencyConstants";
import { fmtDuration } from "../utils/helpers";

const DIFFICULTY_COLORS = { Easy: "#6EE7B7", Medium: "#FCD34D", Hard: "#FCA5A5", Mixed: "#C4B5FD" };

/** Difficulty badge + real LeetCode/HackerRank practice links for a day's DSA topic(s). */
function DsaPracticeLinks({ topics }) {
  const resolved = (topics || []).map(classifyDsaTopic).filter(Boolean);
  if (!resolved.length) return null;
  return (
    <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--border)" }}>
      {resolved.map((r, i) => (
        <div key={i} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6, marginBottom: i < resolved.length - 1 ? 6 : 0 }}>
          <span style={{
            fontSize: 9, fontWeight: 700, padding: "2px 6px", borderRadius: 4,
            color: DIFFICULTY_COLORS[r.difficulty] || "#94A3B8",
            background: `${DIFFICULTY_COLORS[r.difficulty] || "#94A3B8"}1A`,
          }}>
            {r.difficulty}
          </span>
          <span style={{ fontSize: 10, color: "#94A3B8" }}>{r.topic}</span>
          {r.leetcodeUrl && (
            <a href={r.leetcodeUrl} target="_blank" rel="noreferrer" style={{ fontSize: 10, color: "#FCD34D", display: "flex", alignItems: "center", gap: 2, textDecoration: "none" }}>
              LeetCode <ExternalLink size={9} />
            </a>
          )}
          {r.hackerrankUrl && (
            <a href={r.hackerrankUrl} target="_blank" rel="noreferrer" style={{ fontSize: 10, color: "#6EE7B7", display: "flex", alignItems: "center", gap: 2, textDecoration: "none" }}>
              HackerRank <ExternalLink size={9} />
            </a>
          )}
          {!r.leetcodeUrl && !r.hackerrankUrl && (
            <span style={{ fontSize: 10, color: "#475569", fontStyle: "italic" }}>revise solved problems</span>
          )}
        </div>
      ))}
    </div>
  );
}

/**
 * DailyPlanView (Today) — unified command center merging Daily Plan + Daily Mission.
 * Powered entirely by curriculum365.js and useMissionEngine.
 */
export function DailyPlanView({
  setView,
  streak = 0, weekSeconds = 0, goals = {},
  readiness = null, progress = null,
  revisionDays = [], bonusDay = null,
  addDSA, addGithubCommits,
  markDayComplete, isDayComplete,
  toggleTrackComplete, isTrackComplete,
}) {
  const plan = getTodayPlan();
  const yp   = Math.round(yearProgress() * 100);
  const dayNum = plan?.day ?? null;
  const done   = isDayComplete ? isDayComplete(dayNum) : false;

  const [quoteIdx, setQuoteIdx] = useState(() => Math.floor(Math.random() * QUOTES.length));
  const quote = QUOTES[quoteIdx];
  const greeting = useGreeting();
  const weeklyPct = goals?.weekly ? Math.min(100, Math.round((weekSeconds / goals.weekly) * 100)) : 0;

  const planStartIso = getPlanStartDate();
  const startDate = new Date(planStartIso + "T00:00:00");
  const elapsed   = Math.max(0, Math.floor((new Date() - startDate) / 86400000));

  return (
    <div className="page-shell">
      {/* ── HERO ────────────────────────────────────────────────────────────── */}
      <Card style={{
        marginBottom: 20, position: "relative", overflow: "hidden",
        background: "linear-gradient(135deg, rgba(110,231,183,0.08), rgba(196,181,253,0.05))",
        border: "1px solid rgba(255,255,255,0.08)",
      }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 10, color: "#94A3B8", fontSize: 12, fontWeight: 600 }}>
          {greeting.icon}
          <span>{greeting.text} · {formatToday()}</span>
          {plan && (
            <span style={{ marginLeft: "auto", fontSize: 11, color: "#6EE7B7", fontWeight: 700 }}>
              Day {plan.day} / 365
            </span>
          )}
        </div>

        <h1 style={{ fontSize: 23, fontWeight: 700, color: "#fff", margin: "0 0 4px", lineHeight: 1.25 }}>
          {plan ? plan.focus : "Your 365-Day Journey"}
        </h1>
        {plan && (
          <div style={{ fontSize: 12, color: "#64748B", marginBottom: 8 }}>
            Volume {plan.volume} — {plan.volumeTitle} · {stageLabel(plan)}
          </div>
        )}

        <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#94A3B8", fontSize: 12, fontStyle: "italic", marginBottom: 20 }}>
          <Quote size={13} color="#FCD34D" />
          <span>"{quote}"</span>
          <button className="btn-icon-ghost" onClick={() => setQuoteIdx((i) => (i + 1) % QUOTES.length)} title="Next quote">
            <Sparkles size={12} />
          </button>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
          <RingStat value={yp} label="YEAR COMPLETE" sub={`Day ${elapsed} of 365`} color="#6EE7B7" />
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{
              width: 46, height: 46, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
              background: "rgba(251,146,60,0.12)", border: "1px solid rgba(251,146,60,0.3)",
            }}>
              <Flame size={20} color="#FB923C" />
            </div>
            <div>
              <div style={{ fontSize: 20, fontWeight: 700, color: "#fff" }}>{streak}d</div>
              <div style={{ fontSize: 10, color: "#64748B", fontWeight: 700, letterSpacing: "0.06em" }}>STREAK</div>
            </div>
          </div>
          <RingStat value={weeklyPct} label="WEEKLY TARGET" sub={`${fmtDuration(weekSeconds)} logged`} color="#C4B5FD" />
          {plan && (
            <div>
              <div style={{ fontSize: 18, fontWeight: 700, color: plan.dayType === "sunday" ? "#FCD34D" : "#93C5FD" }}>
                {plan.hours}h
              </div>
              <div style={{ fontSize: 10, color: "#64748B", fontWeight: 700, letterSpacing: "0.06em" }}>
                {plan.dayType === "sunday" ? "DEEP WORK" : "TARGET"}
              </div>
            </div>
          )}
        </div>
      </Card>

      {/* ── TODAY'S 4-TRACK PLAN ────────────────────────────────────────────── */}
      {plan ? (
        <Card style={{ marginBottom: 20 }}>
          <div className="page-header" style={{ marginBottom: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <CalendarDays size={15} color="#6EE7B7" />
              <span className="section-label" style={{ marginBottom: 0 }}>
                TODAY'S PLAN — {plan.dayType === "sunday" ? "DEEP WORK DAY" : "STUDY DAY"}
              </span>
            </div>

            {!done ? (
              <button onClick={() => markDayComplete?.(dayNum)} className="btn-accent-soft">
                <CheckCircle2 size={13} /> Mark Day Complete
              </button>
            ) : (
              <div style={{ display: "flex", alignItems: "center", gap: 6, color: "#6EE7B7", fontSize: 12, fontWeight: 700 }}>
                <Trophy size={14} /> Day {plan.day} Complete
              </div>
            )}
          </div>

          <div className="track-grid-4">
            <TrackCard
              icon={<BookOpen size={15} color="#93C5FD" />}
              label="LEARN" accent="#93C5FD"
              duration={plan.dayType === "sunday" ? "90 min" : "60 min"}
              content={joinField(plan.learn)}
              done={isTrackComplete ? isTrackComplete(plan.day, "t1") : false}
              onToggle={() => toggleTrackComplete?.(plan.day, "t1")}
            />
            <TrackCard
              icon={<Code2 size={15} color="#6EE7B7" />}
              label="PRACTICE" accent="#6EE7B7"
              duration={plan.dayType === "sunday" ? "75 min" : "45 min"}
              content={joinField(plan.practice)}
              done={isTrackComplete ? isTrackComplete(plan.day, "t2") : false}
              onToggle={() => toggleTrackComplete?.(plan.day, "t2")}
            />
            <TrackCard
              icon={<Brain size={15} color="#FCD34D" />}
              label="DSA" accent="#FCD34D"
              duration={plan.dayType === "sunday" ? "75 min" : "45 min"}
              content={joinField(plan.dsaTopic)}
              done={isTrackComplete ? isTrackComplete(plan.day, "t3") : false}
              onToggle={() => toggleTrackComplete?.(plan.day, "t3")}
              footer={<DsaPracticeLinks topics={plan.dsaTopic} />}
            />
            <TrackCard
              icon={<Wrench size={15} color="#FB923C" />}
              label="PROJECT" accent="#FB923C"
              duration={plan.dayType === "sunday" ? "60 min" : "30 min"}
              content={joinField(plan.project)}
              done={isTrackComplete ? isTrackComplete(plan.day, "t4") : false}
              onToggle={() => toggleTrackComplete?.(plan.day, "t4")}
            />
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 14 }}>
            {plan.dsaTarget != null && (
              <span style={chipStyle("#FCD34D")}>
                <TargetIcon size={12} /> Solve {plan.dsaTarget} today — {plan.dsaRunningTotal}/{plan.dsaYearTotal ?? DSA_YEAR_TARGET} this year
              </span>
            )}
            {joinField(plan.certification) && (
              <span style={chipStyle("#C4B5FD")}>
                <Award size={12} /> {joinField(plan.certification)}
              </span>
            )}
          </div>

          {plan.checkpoint?.length > 0 && (
            <div className="subtle-tile" style={{ marginTop: 14 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6 }}>
                <ListChecks size={13} color="#64748B" />
                <span style={{ fontSize: 10, fontWeight: 700, color: "#64748B", letterSpacing: "0.06em" }}>CHECKPOINT</span>
              </div>
              <ul style={{ margin: 0, paddingLeft: 18 }}>
                {plan.checkpoint.map((c, i) => (
                  <li key={i} style={{ fontSize: 12, color: "#94A3B8", lineHeight: 1.6 }}>{c}</li>
                ))}
              </ul>
            </div>
          )}

          {plan.weeklyMiniProject?.length > 0 && (
            <div style={{ marginTop: 14, padding: "12px 14px", borderRadius: 10, background: "rgba(110,231,183,0.06)", border: "1px solid rgba(110,231,183,0.2)" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#6EE7B7", letterSpacing: "0.06em", marginBottom: 4 }}>WEEKLY MINI PROJECT</div>
              <div style={{ fontSize: 13, color: "#CBD5E1", lineHeight: 1.5 }}>{joinField(plan.weeklyMiniProject)}</div>
            </div>
          )}

          {plan.weeklyAssessment?.length > 0 && (
            <div style={{ marginTop: 10, padding: "12px 14px", borderRadius: 10, background: "rgba(196,181,253,0.06)", border: "1px solid rgba(196,181,253,0.2)" }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: "#C4B5FD", letterSpacing: "0.06em", marginBottom: 4 }}>WEEKLY ASSESSMENT</div>
              <div style={{ fontSize: 13, color: "#CBD5E1", lineHeight: 1.5 }}>{joinField(plan.weeklyAssessment)}</div>
            </div>
          )}
        </Card>
      ) : (
        <Card style={{ marginBottom: 20 }}>
          <div style={{ fontSize: 13, color: "#64748B", padding: 8 }}>
            {elapsed < 0
              ? `Your plan starts on ${planStartIso}.`
              : "You have completed all 365 days."}
          </div>
        </Card>
      )}

      {/* ── SPACED REPETITION & BONUS (merged from Daily Mission) ───────────── */}
      {(revisionDays.length > 0 || (done && bonusDay)) && (
        <Card style={{ marginBottom: 20 }}>
          {revisionDays.length > 0 && (
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10 }}>
                <RotateCcw size={13} color="#93C5FD" />
                <span className="section-label" style={{ marginBottom: 0 }}>REVISION QUEUE — SPACED REPETITION</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {revisionDays.map((d) => (
                  <div key={d.day} className="subtle-tile" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, padding: "9px 12px" }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: 12, color: "#E2E8F0", fontWeight: 600 }}>Day {d.day}: {d.focus}</div>
                      <div style={{ fontSize: 10, color: "#64748B", marginTop: 2 }}>Volume {d.volume} — {d.volumeTitle}</div>
                    </div>
                    <span style={{ fontSize: 10, fontWeight: 700, color: "#93C5FD", flexShrink: 0 }}>
                      {d.daysAgo}d ago
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {done && bonusDay && (
            <div style={{
              marginTop: revisionDays.length > 0 ? 14 : 0,
              padding: "12px 14px", borderRadius: 10,
              display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap",
              background: "rgba(196,181,253,0.08)", border: "1px solid rgba(196,181,253,0.25)",
            }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <Gift size={16} color="#C4B5FD" />
                <div>
                  <div style={{ fontSize: 11, color: "#C4B5FD", fontWeight: 700 }}>Finished early — up next (Day {bonusDay.day}):</div>
                  <div style={{ fontSize: 12.5, color: "#E2E8F0", marginTop: 2 }}>{bonusDay.focus}</div>
                </div>
              </div>
              {setView && (
                <button className="dash-inline-link" onClick={() => setView("allDays")} style={{ color: "#C4B5FD" }}>
                  Open All Days <ArrowRight size={11} />
                </button>
              )}
            </div>
          )}
        </Card>
      )}

      {/* ── QUICK LOG ───────────────────────────────────────────────────────── */}
      <div className="dash-two-col" style={{ marginBottom: 20 }}>
        <QuickLogCard icon={<Gauge size={15} color="#FCD34D" />} label="LOG DSA PROBLEMS SOLVED TODAY" accent="#FCD34D" onLog={addDSA} />
        <QuickLogCard icon={<Github size={15} color="#93C5FD" />} label="LOG GITHUB COMMITS TODAY" accent="#93C5FD" onLog={addGithubCommits} />
      </div>

      {/* ── CAREER READINESS ────────────────────────────────────────────────── */}
      {readiness && progress && (
        <ReadinessPanel readiness={readiness} progress={progress} />
      )}
    </div>
  );
}

// ─── sub-components ───────────────────────────────────────────────────────────

function TrackCard({ icon, label, accent, duration, content, done = false, onToggle, footer }) {
  return (
    <div style={{
      borderRadius: 10, padding: "14px 16px",
      background: done ? `${accent}0D` : "rgba(255,255,255,0.02)",
      border: `1px solid ${done ? accent + "44" : "rgba(255,255,255,0.06)"}`,
      transition: "all 0.2s",
    }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
          {icon}
          <span style={{ fontSize: 9, fontWeight: 700, color: "#64748B", letterSpacing: "0.06em" }}>{label}</span>
        </div>
        <button onClick={onToggle} className="btn-icon-ghost" title={done ? "Mark incomplete" : "Mark complete"}>
          {done ? <CheckCircle2 size={16} color={accent} /> : <Circle size={16} color="#334155" />}
        </button>
      </div>
      <div style={{ fontSize: 13, fontWeight: 600, color: done ? "#64748B" : "#E2E8F0", textDecoration: done ? "line-through" : "none", lineHeight: 1.4, marginBottom: 8 }}>
        {content}
      </div>
      <div style={{ fontSize: 10, color: accent, fontWeight: 700 }}>{duration}</div>
      {footer}
    </div>
  );
}

function QuickLogCard({ icon, label, accent, onLog }) {
  const [val, setVal] = useState("");
  const submit = () => {
    const n = parseInt(val, 10);
    if (!n || n <= 0) return;
    onLog?.(n);
    setVal("");
  };
  return (
    <Card>
      <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 10 }}>
        {icon}
        <span style={{ fontSize: 10, fontWeight: 700, color: "#64748B", letterSpacing: "0.06em" }}>{label}</span>
      </div>
      <div style={{ display: "flex", gap: 8 }}>
        <input
          value={val}
          onChange={(e) => setVal(e.target.value.replace(/\D/g, ""))}
          onKeyDown={(e) => e.key === "Enter" && submit()}
          placeholder="0"
          inputMode="numeric"
          style={{ width: 80 }}
        />
        <button onClick={submit} className="btn-surface" style={{ color: accent, borderColor: `${accent}55`, background: `${accent}1A` }}>
          <Plus size={13} /> Add
        </button>
      </div>
    </Card>
  );
}

function RingStat({ value, label, sub, color }) {
  const r = 26, c = 2 * Math.PI * r;
  const offset = c - (Math.min(100, Math.max(0, value)) / 100) * c;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
      <svg width={64} height={64} style={{ transform: "rotate(-90deg)" }}>
        <circle cx={32} cy={32} r={r} stroke="rgba(255,255,255,0.08)" strokeWidth={6} fill="none" />
        <circle cx={32} cy={32} r={r} stroke={color} strokeWidth={6} fill="none"
          strokeDasharray={c} strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.6s ease" }} />
        <text x={32} y={36} textAnchor="middle" fill="#fff" fontSize="13" fontWeight="700"
          style={{ transform: "rotate(90deg)", transformOrigin: "32px 32px", fontFamily: "inherit" }}>
          {value}%
        </text>
      </svg>
      <div>
        <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "#64748B" }}>{label}</div>
        {sub && <div style={{ fontSize: 11, color: "#94A3B8", marginTop: 2 }}>{sub}</div>}
      </div>
    </div>
  );
}

function useGreeting() {
  const h = new Date().getHours();
  if (h < 12) return { text: "Good morning", icon: <Sunrise size={14} color="#FCD34D" /> };
  if (h < 18) return { text: "Good afternoon", icon: <Sun size={14} color="#FCD34D" /> };
  return { text: "Good evening", icon: <Moon size={14} color="#C4B5FD" /> };
}

function formatToday() {
  return new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

const chipStyle = (color) => ({
  display: "flex", alignItems: "center", gap: 5,
  fontSize: 11, fontWeight: 700, color,
  background: `${color}1A`, border: `1px solid ${color}44`,
  borderRadius: 8, padding: "6px 10px",
});
