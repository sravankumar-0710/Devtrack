import { useState } from "react";
import { BookMarked, Library } from "lucide-react";
import { SyllabusResourcesView } from "./SyllabusResourcesView";
import { ResourcesView } from "./ResourcesView";

/**
 * LibraryView — unified tabbed workspace combining Syllabus Reference Platforms
 * and Personal Resources & Saved Links.
 */
export function LibraryView(props) {
  const [tab, setTab] = useState(() => (props.initialTab === "syllabus" ? "syllabus" : "saved"));

  return (
    <div className="page-shell">
      <div className="page-header" style={{ marginBottom: 18 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            {tab === "syllabus" ? <BookMarked size={18} color="#f4f4f4" /> : <Library size={18} color="#f4f4f4" />}
            <h1 className="page-title">Library</h1>
          </div>
          <div style={{ fontSize: 12, color: "var(--text-muted)" }}>
            {tab === "syllabus"
              ? "Recommended platforms referenced across the 365-day plan"
              : "Your personal courses, docs, and saved link cards"}
          </div>
        </div>

        <div className="planner-segment">
          <button
            onClick={() => setTab("saved")}
            className={`planner-segment-btn ${tab === "saved" ? "planner-segment-btn-active" : ""}`}
          >
            Saved &amp; Links
          </button>
          <button
            onClick={() => setTab("syllabus")}
            className={`planner-segment-btn ${tab === "syllabus" ? "planner-segment-btn-active" : ""}`}
          >
            Syllabus
          </button>
        </div>
      </div>

      {tab === "syllabus" ? (
        <SyllabusResourcesView {...props} embedded />
      ) : (
        <ResourcesView {...props} embedded />
      )}
    </div>
  );
}
