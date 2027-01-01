import { useState } from "react";
import { Library, Link2, Plus } from "lucide-react";
import { SectionTitle, EmptyState } from "../components/UI";
import { Card } from "../components/Card";
import { RecordManager } from "../components/RecordManager";
import { LinkCard } from "../components/LinkCard";
import { RESOURCE_FIELDS } from "../data/consistencyConstants";

const inputStyle = {
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.1)",
  borderRadius: 6,
  padding: "8px 10px",
  fontSize: 12,
  color: "#E2E8F0",
  fontFamily: "inherit",
  outline: "none",
};

/**
 * ResourcesView — combined Resources tracker & Link Vault.
 */
export function ResourcesView({
  resources = [],
  linkCards = [],
  addItem,
  updateItem,
  deleteItem,
}) {
  const [tab, setTab] = useState("resources"); // resources | links
  const [form, setForm] = useState({ url: "", title: "", description: "" });

  const handleAddLink = () => {
    const url = normalizeUrl(form.url);
    if (!url || !form.title.trim()) return;
    addItem?.("linkCards", {
      url,
      title: form.title.trim(),
      description: form.description.trim(),
    });
    setForm({ url: "", title: "", description: "" });
  };

  return (
    <div style={{ maxWidth: 1080, margin: "0 auto", padding: "28px 24px 60px" }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 4 }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            {tab === "resources" ? <Library size={18} color="#C4B5FD" /> : <Link2 size={18} color="#93C5FD" />}
            <h1 style={{ fontSize: 18, fontWeight: 700, color: "#fff", margin: 0 }}>
              Resources &amp; Links
            </h1>
          </div>
          <SectionTitle style={{ marginBottom: 0 }}>
            {tab === "resources"
              ? "Courses, videos, books & reference materials"
              : "Save links as cards — where they go, and what they teach you"}
          </SectionTitle>
        </div>

        {/* Segmented tab switcher */}
        <div className="planner-segment">
          <button
            onClick={() => setTab("resources")}
            className={`planner-segment-btn ${tab === "resources" ? "planner-segment-btn-active" : ""}`}
          >
            Resources ({resources.length})
          </button>
          <button
            onClick={() => setTab("links")}
            className={`planner-segment-btn ${tab === "links" ? "planner-segment-btn-active" : ""}`}
          >
            Link Vault ({linkCards.length})
          </button>
        </div>
      </div>

      <div style={{ marginTop: 18 }}>
        {tab === "resources" ? (
          <RecordManager
            title="Resources"
            fields={RESOURCE_FIELDS}
            items={resources}
            accent="#C4B5FD"
            onAdd={(item) => addItem?.("resources", item)}
            onDelete={(id) => deleteItem?.("resources", id)}
            onUpdate={(id, patch) => updateItem?.("resources", id, patch)}
          />
        ) : (
          <>
            <Card style={{ marginBottom: 18 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                <input
                  placeholder="https://example.com"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && handleAddLink()}
                  style={{ ...inputStyle, flex: "1 1 220px" }}
                />
                <input
                  placeholder="Title (where it takes you)"
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && handleAddLink()}
                  style={{ ...inputStyle, flex: "1 1 200px" }}
                />
                <input
                  placeholder="What it teaches you"
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  onKeyDown={(e) => e.key === "Enter" && handleAddLink()}
                  style={{ ...inputStyle, flex: "1 1 240px" }}
                />
                <button
                  onClick={handleAddLink}
                  style={{
                    background: "#6EE7B7",
                    color: "#000",
                    border: "none",
                    borderRadius: 6,
                    padding: "8px 14px",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 4,
                  }}
                >
                  <Plus size={13} /> Add
                </button>
              </div>
            </Card>

            {linkCards.length === 0 ? (
              <EmptyState message="No links saved yet." />
            ) : (
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))",
                  gap: 14,
                }}
              >
                {linkCards.map((item) => (
                  <LinkCard
                    key={item.id}
                    item={item}
                    onDelete={(id) => deleteItem?.("linkCards", id)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function normalizeUrl(raw) {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}
