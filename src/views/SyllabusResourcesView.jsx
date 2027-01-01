import { BookMarked, ExternalLink, Plus, CheckCircle2 } from "lucide-react";
import { useMemo } from "react";
import { Card } from "../components/Card";
import { SectionTitle } from "../components/UI";
import AnimatedList from "../components/AnimatedList";
import { CURRICULUM_RESOURCES } from "../data/curriculumResources";

/**
 * SyllabusResourcesView — read-only reference page listing every platform
 * the 365-day curriculum expects you to pull Learn/Practice/DSA work from
 * (freeCodeCamp, MDN, LeetCode, Kaggle, etc). This is what a day's bare
 * "15 exercises" or "solve 1 problem" is implicitly pointing at.
 *
 * Each item can be pushed into the personal "Resources" tracker (the
 * editable page) with one click, via the same addItem("resources", ...)
 * mutation that page uses.
 */
export function SyllabusResourcesView({ resources = [], addItem, embedded = false }) {
  const addedNames = useMemo(
    () => new Set(resources.map((r) => (r.resource || "").trim().toLowerCase())),
    [resources]
  );

  const addToTracker = (item) => {
    addItem("resources", {
      resource: item.name,
      type: "Course",
      link: item.url || "",
      status: "To Start",
    });
  };

  return (
    <div className={embedded ? "" : "page-shell"}>
      {!embedded && (
        <>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <BookMarked size={18} color="#f4f4f4" />
            <h1 className="page-title">Resources (Syllabus)</h1>
          </div>
          <SectionTitle>
            The platforms the 365-day plan expects you to use for Learn, Practice, and DSA
          </SectionTitle>
        </>
      )}

      <div style={{ fontSize: 13.5, color: "var(--text-secondary)", margin: embedded ? "0 0 18px" : "6px 0 22px", lineHeight: 1.65 }}>
        When a day just says "15 exercises" or "solve 1 problem" without a link, this is where it's
        meant to come from — the syllabus states these once up front instead of repeating them on
        all 365 days. Click "Add to tracker" to copy any of these into your personal Resources page.
      </div>

      {CURRICULUM_RESOURCES.map((group) => (
        <Card key={group.category} style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: group.color, letterSpacing: "0.06em", marginBottom: 12 }}>
            {group.category.toUpperCase()}
          </div>
          <AnimatedList
            items={group.items.map((item, i) => ({ ...item, id: `${group.category}-${i}` }))}
            width="100%"
            maxHeight="none"
            gap={8}
            radius={12}
            animation="pop"
            stagger={0.03}
            showGradients={false}
            animateOnce
            frame={false}
            theme="dark"
            renderItem={(item) => {
              const already = addedNames.has(item.name.trim().toLowerCase());
              return (
                <div style={{
                  display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12,
                  width: "100%", minWidth: 0,
                }}>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                      <span style={{ fontSize: 14, fontWeight: 600, color: "#f4f4f4" }}>{item.name}</span>
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(ev) => ev.stopPropagation()}
                          style={{ color: "rgba(244, 244, 244,0.5)", display: "flex" }}
                        >
                          <ExternalLink size={12} />
                        </a>
                      )}
                    </div>
                    <div style={{ fontSize: 12, color: "rgba(244, 244, 244,0.55)", marginTop: 3 }}>{item.note}</div>
                  </div>
                  <button
                    onClick={(ev) => { ev.stopPropagation(); addToTracker(item); }}
                    disabled={already}
                    style={{
                      display: "flex", alignItems: "center", gap: 6, flexShrink: 0,
                      background: already ? "rgba(244, 244, 244,0.08)" : "rgba(244, 244, 244,0.12)",
                      border: `1px solid ${already ? "rgba(244, 244, 244,0.18)" : "rgba(244, 244, 244,0.28)"}`,
                      color: "#f4f4f4",
                      borderRadius: 8, padding: "7px 12px", fontSize: 12, fontWeight: 700,
                      cursor: already ? "default" : "pointer", fontFamily: "inherit",
                      opacity: already ? 0.72 : 1,
                    }}
                  >
                    {already ? <><CheckCircle2 size={12} /> Added</> : <><Plus size={12} /> Add to tracker</>}
                  </button>
                </div>
              );
            }}
          />
        </Card>
      ))}
    </div>
  );
}
