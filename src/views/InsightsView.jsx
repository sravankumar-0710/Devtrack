import { useState } from "react";
import { TrendingUp, BarChart3 } from "lucide-react";
import { ReportsView } from "./ReportsView";
import { StatisticsView } from "./StatisticsView";

/**
 * InsightsView — unified tabbed workspace combining Reports (time charts)
 * and Statistics (curriculum & long-term milestones).
 */
export function InsightsView(props) {
  const [tab, setTab] = useState(() => (props.initialTab === "statistics" ? "statistics" : "reports"));

  return (
    <div className="page-shell">
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            {tab === "reports" ? <TrendingUp size={18} color="#f4f4f4" /> : <BarChart3 size={18} color="#f4f4f4" />}
            <h1 className="page-title">Insights</h1>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {tab === "reports"
              ? "Study duration charts, weekly trends, and category breakdowns"
              : "Long-term streaks, curriculum volume progress, and milestones"}
          </div>
        </div>

        <div className="planner-segment">
          <button
            onClick={() => setTab("reports")}
            className={`planner-segment-btn ${tab === "reports" ? "planner-segment-btn-active" : ""}`}
          >
            Reports
          </button>
          <button
            onClick={() => setTab("statistics")}
            className={`planner-segment-btn ${tab === "statistics" ? "planner-segment-btn-active" : ""}`}
          >
            Statistics
          </button>
        </div>
      </div>

      {tab === "reports" ? (
        <ReportsView {...props} embedded />
      ) : (
        <StatisticsView {...props} embedded />
      )}
    </div>
  );
}
