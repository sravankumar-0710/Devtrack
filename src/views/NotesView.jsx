import { useState, useMemo, useEffect } from "react";
import { StickyNote, Search, Plus, Pin, Trash2, Save } from "lucide-react";
import { Card } from "../components/Card";
import AnimatedList from "../components/AnimatedList";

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

const SUBJECT_ACCENTS = ["#f4f4f4", "#d4d4d4", "#a2a2a2", "#e4e4e4", "#a2a2a2", "#d4d4d4"];
function subjectColor(subject) {
  if (!subject) return "#a2a2a2";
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
        <Card className="notes-list-pane" style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <StickyNote size={15} color="#f4f4f4" />
                <h1 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>Study Notes</h1>
              </div>
              <div style={{ fontSize: 10, color: "#727272", marginTop: 2 }}>
                {notes.length} saved
              </div>
            </div>

            <button onClick={startNewNote} className="btn-accent" style={{ padding: "7px 12px", fontSize: 11 }}>
              <Plus size={13} /> New
            </button>
          </div>

          <div className="search-box" style={{ marginBottom: 8 }}>
            <Search size={12} color="#727272" />
            <input
              placeholder="Search notes..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {/* Subject Filter */}
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            style={{
              width: "100%", marginBottom: 12,
              background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 8, padding: "7px 10px", color: "#f4f4f4", fontSize: 11, fontFamily: "inherit",
            }}
          >
            <option value="all">All subjects</option>
            {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* Notes List */}
          {filtered.length === 0 ? (
            <div style={{ fontSize: 12.5, color: "rgba(244, 244, 244,0.45)", textAlign: "center", padding: "28px 8px" }}>
              {notes.length === 0 ? "No notes yet — click + New." : "No matching notes."}
            </div>
          ) : (
            <AnimatedList
              items={filtered}
              width="100%"
              maxHeight="calc(100vh - 300px)"
              gap={8}
              radius={12}
              animation="pop"
              stagger={0.03}
              animateOnce
              frame={false}
              theme="dark"
              onItemSelect={(n) => selectNote(n)}
              renderItem={(n) => {
                const active = !isCreating && activeNote?.id === n.id;
                const accent = subjectColor(n.subject);
                return (
                  <div style={{ width: "100%", minWidth: 0, textAlign: "left" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: 6 }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        fontSize: 10, fontWeight: 700, color: accent,
                        background: `${accent}18`, padding: "2px 7px", borderRadius: 999,
                        maxWidth: "85%", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        <span style={{ width: 5, height: 5, borderRadius: "50%", background: accent, flexShrink: 0 }} />
                        {n.subject || "General"}
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 5, flexShrink: 0 }}>
                        {active && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#f4f4f4" }} title="Open" />}
                        {n.pinned && <Pin size={11} color="#f4f4f4" />}
                      </div>
                    </div>

                    <div style={{
                      fontSize: 13.5, fontWeight: 700, color: active ? "#f4f4f4" : "#e4e4e4", marginBottom: 4,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {n.title || "Untitled Note"}
                    </div>

                    <div style={{
                      fontSize: 12, color: "rgba(244, 244, 244,0.55)", lineHeight: 1.45, marginBottom: 6,
                      display: "-webkit-box", WebkitLineClamp: 2, WebkitBoxOrient: "vertical", overflow: "hidden",
                    }}>
                      {n.content || "No content yet..."}
                    </div>

                    <div className="mono-num" style={{ fontSize: 10.5, color: "rgba(244, 244, 244,0.4)" }}>
                      {formatRelativeTime(n.updatedAt || n.createdAt)}
                    </div>
                  </div>
                );
              }}
            />
          )}
        </Card>

        {/* ── RIGHT PANE: NOTE EDITOR ─────────────────────────────────────── */}
        <Card className="notes-editor-pane" style={{ padding: "26px 28px" }}>
          {!activeNote && !isCreating ? (
            <div style={{
              flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", gap: 12, color: "#727272", minHeight: 420,
            }}>
              <StickyNote size={28} color="#535353" />
              <div style={{ fontSize: 13 }}>Select a note or create a new one to start writing.</div>
              <button
                onClick={startNewNote}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  padding: "8px 16px", borderRadius: 8, border: "none",
                  background: "#f4f4f4", color: "#000",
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
                      padding: "6px 10px", fontSize: 12, color: "#f4f4f4", fontFamily: "inherit",
                    }}
                  />

                  <button
                    onClick={handleTogglePin}
                    style={{
                      display: "inline-flex", alignItems: "center", gap: 5,
                      padding: "6px 11px", borderRadius: 8, cursor: "pointer",
                      fontSize: 11, fontWeight: 700, fontFamily: "inherit",
                      background: draft.pinned ? "rgba(244, 244, 244,0.14)" : "rgba(255,255,255,0.03)",
                      border: `1px solid ${draft.pinned ? "rgba(244, 244, 244,0.4)" : "rgba(255,255,255,0.1)"}`,
                      color: draft.pinned ? "#f4f4f4" : "#a2a2a2",
                    }}
                  >
                    <Pin size={12} /> {draft.pinned ? "Pinned" : "Pin"}
                  </button>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <button onClick={handleDelete} className="btn-danger-ghost">
                    <Trash2 size={12} /> {isCreating ? "Cancel" : "Delete"}
                  </button>

                  <button onClick={handleSave} className="btn-accent" style={{ padding: "7px 14px", fontSize: 11 }}>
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
                  padding: "0 0 8px", fontSize: 24, fontWeight: 700, color: "#fff",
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
                  padding: "0 0 12px", fontSize: 11, color: "#727272",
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
                  border: "1px solid rgba(255,255,255,0.05)",
                  borderRadius: 12, padding: "18px 20px",
                  color: "#f4f4f4", fontSize: 13.5, lineHeight: 1.78,
                  fontFamily: "inherit", outline: "none",
                }}
              />

              {/* Footer status bar */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                fontSize: 11, color: "#727272", marginTop: 12,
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
