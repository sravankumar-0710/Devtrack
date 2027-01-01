import { useState, useMemo, useEffect } from "react";
import { StickyNote, Search, Plus, Pin, Trash2, Save } from "lucide-react";
import { Card } from "../components/Card";

function formatRelativeTime(iso) {
  if (!iso) return "Just now";
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 60000) return "Just now";
  const mins = Math.floor(diffMs / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

function countWords(text) {
  const trimmed = (text || "").trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

const SUBJECT_ACCENTS = ["#6EE7B7", "#93C5FD", "#C4B5FD", "#FCD34D", "#FB923C", "#FCA5A5"];
function subjectColor(subject) {
  if (!subject) return "#94A3B8";
  let hash = 0;
  for (let i = 0; i < subject.length; i++) hash = (hash * 31 + subject.charCodeAt(i)) >>> 0;
  return SUBJECT_ACCENTS[hash % SUBJECT_ACCENTS.length];
}

/**
 * NotesView — Focus Flow-inspired 2-pane Study Notes editor,
 * keeping DevTrack's existing dark color palette and Firebase sync.
 */
export function NotesView({ notes = [], addItem, updateItem, deleteItem, showNotif }) {
  const [query, setQuery] = useState("");
  const [subjectFilter, setSubjectFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);

  const [draft, setDraft] = useState({
    title: "",
    subject: "",
    tags: "",
    content: "",
    pinned: false,
  });

  // Collect unique subjects for the filter dropdown
  const subjects = useMemo(() => {
    const set = new Set();
    notes.forEach((n) => {
      if (n.subject?.trim()) set.add(n.subject.trim());
    });
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [notes]);

  // Filter and sort (pinned first, then most recently updated)
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...notes]
      .filter((n) => {
        if (subjectFilter !== "all" && (n.subject || "").trim() !== subjectFilter) return false;
        if (!q) return true;
        return (
          n.title?.toLowerCase().includes(q) ||
          n.subject?.toLowerCase().includes(q) ||
          n.tags?.toLowerCase().includes(q) ||
          n.content?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (!!a.pinned !== !!b.pinned) return a.pinned ? -1 : 1;
        return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
      });
  }, [notes, query, subjectFilter]);

  const activeNote = !isCreating
    ? notes.find((n) => n.id === selectedId) || filtered[0] || null
    : null;

  // Keep editor synced when switching notes
  useEffect(() => {
    if (isCreating) return;
    if (activeNote) {
      if (selectedId !== activeNote.id) setSelectedId(activeNote.id);
      setDraft({
        title: activeNote.title || "",
        subject: activeNote.subject || "",
        tags: activeNote.tags || "",
        content: activeNote.content || "",
        pinned: !!activeNote.pinned,
      });
    } else {
      setDraft({ title: "", subject: "", tags: "", content: "", pinned: false });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeNote?.id, isCreating]);

  const startNewNote = () => {
    setIsCreating(true);
    setSelectedId(null);
    setDraft({
      title: "",
      subject: subjectFilter !== "all" ? subjectFilter : "",
      tags: "",
      content: "",
      pinned: false,
    });
  };

  const selectNote = (note) => {
    setIsCreating(false);
    setSelectedId(note.id);
    setDraft({
      title: note.title || "",
      subject: note.subject || "",
      tags: note.tags || "",
      content: note.content || "",
      pinned: !!note.pinned,
    });
  };

  const handleSave = () => {
    const title = draft.title.trim() || "Untitled Note";
    const payload = {
      title,
      subject: draft.subject.trim(),
      tags: draft.tags.trim(),
      content: draft.content,
      pinned: !!draft.pinned,
    };
    if (isCreating || !activeNote) {
      addItem?.("notes", payload);
      setIsCreating(false);
      showNotif?.("Note created");
    } else {
      updateItem?.("notes", activeNote.id, payload);
      showNotif?.("Changes saved");
    }
  };

  const handleTogglePin = () => {
    const nextPinned = !draft.pinned;
    setDraft((d) => ({ ...d, pinned: nextPinned }));
    if (!isCreating && activeNote) {
      updateItem?.("notes", activeNote.id, { pinned: nextPinned });
    }
  };

  const handleDelete = () => {
    if (isCreating) {
      setIsCreating(false);
      return;
    }
    if (!activeNote) return;
    deleteItem?.("notes", activeNote.id);
    setSelectedId(null);
    showNotif?.("Note deleted");
  };

  const words = countWords(draft.content);
  const lastSavedText = activeNote
    ? formatRelativeTime(activeNote.updatedAt || activeNote.createdAt)
    : "Unsaved draft";

  return (
    <div className="notes-shell-page">
      <div className="notes-layout">
        {/* ── LEFT PANE: NOTES LIST ───────────────────────────────────────── */}
        <Card className="notes-list-pane" style={{ padding: 16 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <StickyNote size={15} color="#6EE7B7" />
                <h1 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>Study Notes</h1>
              </div>
              <div style={{ fontSize: 10, color: "#64748B", marginTop: 2 }}>
                {notes.length} saved
              </div>
            </div>

            <button
              onClick={startNewNote}
              style={{
                display: "inline-flex", alignItems: "center", gap: 4,
                padding: "7px 12px", borderRadius: 8, border: "none",
                background: "#6EE7B7", color: "#000",
                fontSize: 11, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
              }}
            >
              <Plus size={13} /> New
            </button>
          </div>

          {/* Search */}
          <div style={{
            display: "flex", alignItems: "center", gap: 7,
            background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: 8, padding: "7px 10px", marginBottom: 8,
          }}>
            <Search size={12} color="#64748B" />
            <input
              placeholder="Search notes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              style={{ flex: 1, background: "transparent", border: "none", outline: "none", color: "#E2E8F0", fontSize: 12, fontFamily: "inherit", padding: 0 }}
            />
          </div>

          {/* Subject Filter */}
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            style={{
              width: "100%", marginBottom: 12,
              background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 8, padding: "7px 10px", color: "#E2E8F0", fontSize: 11, fontFamily: "inherit",
            }}
          >
            <option value="all">All subjects</option>
            {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* Notes List */}
          <div className="notes-list-scroll">
            {filtered.length === 0 ? (
              <div style={{ fontSize: 12, color: "#64748B", textAlign: "center", padding: "28px 8px" }}>
                {notes.length === 0 ? "No notes yet — click + New." : "No matching notes."}
              </div>
            ) : (
              filtered.map((n) => {
                const active = !isCreating && activeNote?.id === n.id;
                const accent = subjectColor(n.subject);
                return (
                  <button
                    key={n.id}
                    onClick={() => selectNote(n)}
                    className={`notes-list-item ${active ? "notes-list-item-active" : ""}`}
                  >
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: 6 }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        fontSize: 9, fontWeight: 700, color: accent,
                        background: `${accent}18`, padding: "2px 7px", borderRadius: 999,
                        maxWidth: "85%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        <span style={{ width: 5, height: 5, borderRadius: "50%", background: accent, flexShrink: 0 }} />
                        {n.subject || "General"}
                      </span>
                      {n.pinned && <Pin size={11} color="#6EE7B7" style={{ flexShrink: 0 }} />}
                    </div>

                    <div style={{
                      fontSize: 12.5, fontWeight: 700, color: "#fff", marginBottom: 4,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {n.title || "Untitled Note"}
                    </div>

                    <div style={{
                      fontSize: 11, color: "#94A3B8", lineHeight: 1.4, marginBottom: 6,
                      display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                    }}>
                      {n.content || "No content yet..."}
                    </div>

                    <div style={{ fontSize: 10, color: "#64748B" }}>
                      {formatRelativeTime(n.updatedAt || n.createdAt)}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* ── RIGHT PANE: NOTE EDITOR ─────────────────────────────────────── */}
        <Card className="notes-editor-pane" style={{ padding: 20 }}>
          {!activeNote && !isCreating ? (
            <div style={{
              flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", gap: 12, color: "#64748B", minHeight: 420,
            }}>
              <StickyNote size={28} color="#475569" />
              <div style={{ fontSize: 13 }}>Select a note or create a new one to start writing.</div>
              <button
                onClick={startNewNote}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  padding: "8px 16px", borderRadius: 8, border: "none",
                  background: "#6EE7B7", color: "#000",
                  fontSize: 12, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
                }}
              >
                <Plus size={14} /> New Note
              </button>
            </div>
          ) : (
            <>
              {/* Editor Top Toolbar */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: 10, flexWrap: "wrap", paddingBottom: 14,
                borderBottom: "1px solid rgba(255,255,255,0.07)", marginBottom: 16,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", flex: "1 1 240px" }}>
                  <input
                    value={draft.subject}
                    onChange={(e) => setDraft({ ...draft, subject: e.target.value })}
                    placeholder="Subject (e.g. DSA)"
                    style={{
                      width: 170, background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.1)", borderRadius: 8,
                      padding: "6px 10px", fontSize: 12, color: "#E2E8F0", fontFamily: "inherit",
                    }}
                  />

                  <button
                    onClick={handleTogglePin}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 5,
                      padding: "6px 11px", borderRadius: 8, cursor: "pointer",
                      fontSize: 11, fontWeight: 700, fontFamily: "inherit",
                      background: draft.pinned ? "rgba(110,231,183,0.14)" : "rgba(255,255,255,0.03)",
                      border: `1px solid ${draft.pinned ? "rgba(110,231,183,0.4)" : "rgba(255,255,255,0.1)"}`,
                      color: draft.pinned ? "#6EE7B7" : "#94A3B8",
                    }}
                  >
                    <Pin size={12} /> {draft.pinned ? "Pinned" : "Pin"}
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button
                    onClick={handleDelete}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 5,
                      padding: "7px 12px", borderRadius: 8, cursor: "pointer",
                      fontSize: 11, fontWeight: 700, fontFamily: "inherit",
                      background: "rgba(252,165,165,0.1)",
                      border: "1px solid rgba(252,165,165,0.3)",
                      color: "#FCA5A5",
                    }}
                  >
                    <Trash2 size={12} /> {isCreating ? "Cancel" : "Delete"}
                  </button>

                  <button
                    onClick={handleSave}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 6,
                      padding: "7px 14px", borderRadius: 8, border: "none",
                      background: "#6EE7B7", color: "#000", cursor: "pointer",
                      fontSize: 11, fontWeight: 700, fontFamily: "inherit",
                    }}
                  >
                    <Save size={12} /> Save Changes
                  </button>
                </div>
              </div>

              {/* Title */}
              <input
                value={draft.title}
                onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                placeholder="Note title..."
                style={{
                  width: "100%", background: "transparent", border: "none", outline: "none",
                  padding: "0 0 8px", fontSize: 22, fontWeight: 700, color: "#fff",
                  fontFamily: "inherit",
                }}
              />

              {/* Compact Tags input */}
              <input
                value={draft.tags}
                onChange={(e) => setDraft({ ...draft, tags: e.target.value })}
                placeholder="Tags (comma separated, optional)"
                style={{
                  width: "100%", background: "transparent", border: "none", outline: "none",
                  padding: "0 0 12px", fontSize: 11, color: "#64748B",
                  fontFamily: "inherit",
                }}
              />

              {/* Content textarea */}
              <textarea
                value={draft.content}
                onChange={(e) => setDraft({ ...draft, content: e.target.value })}
                placeholder="Write your notes here..."
                style={{
                  flex: 1, minHeight: 360, width: "100%", resize: "vertical",
                  background: "rgba(255,255,255,0.025)",
                  border: "1px solid rgba(255,255,255,0.07)",
                  borderRadius: 10, padding: "16px 18px",
                  color: "#E2E8F0", fontSize: 13, lineHeight: 1.7,
                  fontFamily: "inherit", outline: "none",
                }}
              />

              {/* Footer status bar */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                fontSize: 11, color: "#64748B", marginTop: 12,
              }}>
                <span>{words} {words === 1 ? "word" : "words"}</span>
                <span>{isCreating ? "Not saved yet" : `Last saved ${lastSavedText}`}</span>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
