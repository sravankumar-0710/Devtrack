import { CheckCircle, Clock, AlertCircle } from "lucide-react";
import { fmtDuration } from "../utils/helpers";

const DAYS_SHORT = ["Su","Mo","Tu","We","Th","Fr","Sa"];

/**
 * ActivityGoalCard — shows today's progress for a single activity goal.
 *
 * Props:
 *   goal        { id, categoryId, targetSeconds, reminderTime, days, enabled }
 *   category    { name, color }
 *   doneSecs    number — how many seconds logged today for this category
 */
export function ActivityGoalCard({ goal, category, doneSecs }) {
  const pct      = Math.min(100, Math.round((doneSecs / goal.targetSeconds) * 100));
  const done     = doneSecs >= goal.targetSeconds;
  const remaining = Math.max(0, goal.targetSeconds - doneSecs);
  const color    = category?.color || "#f4f4f4";

  return (
    <div style={{
      background:   done ? `${color}10` : "rgba(255,255,255,0.03)",
      border:       `1px solid ${done ? color + "40" : "rgba(255,255,255,0.07)"}`,
      borderRadius: 12,
      padding:      "14px 16px",
      transition:   "all 0.3s",
    }}>
      {/* Header row */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:10 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:10, height:10, borderRadius:"50%", background:color, flexShrink:0 }} />
          <span style={{ fontSize:14, fontWeight:700, color:"#f4f4f4" }}>{category?.name || "Unknown"}</span>
        </div>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          {/* Active days */}
          <div style={{ display:"flex", gap:3 }}>
            {DAYS_SHORT.map((d, i) => {
              const active = (goal.days || [0,1,2,3,4,5,6]).includes(i);
              return (
                <span key={i} style={{
                  fontSize:10.5, fontWeight:700, width:22, height:22,
                  borderRadius:5, display:"flex", alignItems:"center", justifyContent:"center",
                  background: active ? `${color}25` : "rgba(255,255,255,0.03)",
                  color:      active ? color : "#404040",
                }}>
                  {d}
                </span>
              );
            })}
          </div>
          {/* Reminder time */}
          {goal.reminderTime && (
            <span className="mono-num" style={{ fontSize:11.5, color:"#727272", display:"flex", alignItems:"center", gap:3 }}>
              <Clock size={11} /> {goal.reminderTime}
            </span>
          )}
          {/* Status icon */}
          {done
            ? <CheckCircle size={16} color={color} />
            : <AlertCircle size={16} color="#d4d4d4" />
          }
        </div>
      </div>

      {/* Progress bar */}
      <div style={{ background:"rgba(255,255,255,0.06)", borderRadius:4, height:6, overflow:"hidden", marginBottom:8 }}>
        <div style={{
          width:        `${pct}%`,
          height:       "100%",
          background:   done ? color : `linear-gradient(90deg, ${color}99, ${color})`,
          borderRadius: 4,
          transition:   "width 0.5s ease",
        }} />
      </div>

      {/* Stats row */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <span className="mono-num" style={{ fontSize:12.5, color:"#a2a2a2" }}>
          {fmtDuration(doneSecs)} / {fmtDuration(goal.targetSeconds)}
        </span>
        <span className="mono-num" style={{ fontSize:12.5, fontWeight:700, color: done ? color : "#d4d4d4" }}>
          {done ? "✓ COMPLETE" : `${remaining > 0 ? fmtDuration(remaining) + " left" : "0m left"} · ${pct}%`}
        </span>
      </div>
    </div>
  );
}