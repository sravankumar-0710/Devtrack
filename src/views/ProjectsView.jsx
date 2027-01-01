import { useState, useMemo, useEffect } from "react";
import {
  Code2, Search, Plus, Trash2, Save,
  ExternalLink, Target, Calendar, Layers,
} from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  CheckmarkCircle02Icon, CircleIcon, Delete02Icon, Add01Icon,
} from "@hugeicons/core-free-icons";
import { Card } from "../components/Card";
import { ProgressBar } from "../components/UI";
import AnimatedList from "../components/AnimatedList";

const STATUS_OPTIONS = ["Idea", "Not Started", "In Progress", "Completed"];
const DIFFICULTY_OPTIONS = ["Beginner", "Intermediate", "Advanced"];

const STATUS_COLORS = {
  Idea: "#a2a2a2",
  "Not Started": "#727272",
  "In Progress": "#e4e4e4",
  Completed: "#f4f4f4",
};

const DIFF_COLORS = {
  Beginner: "#f4f4f4",
  Intermediate: "#d4d4d4",
  Advanced: "#d4d4d4",
};

function normalizeUrl(raw) {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  if (!/^https?:\/\//i.test(trimmed)) return `https://${trimmed}`;
  return trimmed;
}

function emptyDraft() {
  return {
    project: "",
    status: "In Progress",
    difficulty: "Intermediate",
    techStack: "",
    startDate: "",
    endDate: "",
    github: "",
    progress: 0,
    notes: "",
    miniGoals: [],
  };
}

function normalizeGoals(val) {
  if (Array.isArray(val)) return val;
  if (val && typeof val === "object") return Object.values(val);
  return [];
}

function computeProgress(draft) {
  const goals = normalizeGoals(draft.miniGoals);
  if (goals.length > 0) {
    const done = goals.filter((g) => g.done).length;
    return Math.round((done / goals.length) * 100);
  }
  return Math.max(0, Math.min(100, Number(draft.progress) || 0));
}

/**
 * ProjectsView — 2-pane workspace matching Study Notes,
 * extended with mini goals (milestones), auto-calculated progress,
 * tech stack, GitHub link, dates, and project notes.
 */
export function ProjectsView({ devProjects = [], addProject, updateProject, deleteProject, addItem, updateItem, deleteItem, showNotif }) {
  const onAddProject = addProject || ((item) => addItem?.("devProjects", item));
  const onUpdateProject = updateProject || ((id, patch) => updateItem?.("devProjects", id, patch));
  const onDeleteProject = deleteProject || ((id) => deleteItem?.("devProjects", id));
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedId, setSelectedId] = useState(null);
  const [isCreating, setIsCreating] = useState(false);
  const [draft, setDraft] = useState(emptyDraft);
  const [newGoal, setNewGoal] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return [...devProjects]
      .filter((p) => {
        if (statusFilter !== "all" && p.status !== statusFilter) return false;
        if (!q) return true;
        return (
          p.project?.toLowerCase().includes(q) ||
          p.techStack?.toLowerCase().includes(q) ||
          p.notes?.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const order = { "In Progress": 0, Idea: 1, "Not Started": 2, Completed: 3 };
        const diff = (order[a.status] ?? 4) - (order[b.status] ?? 4);
        if (diff !== 0) return diff;
        return new Date(b.updatedAt || b.createdAt || 0) - new Date(a.updatedAt || a.createdAt || 0);
      });
  }, [devProjects, query, statusFilter]);

  const activeProject = !isCreating
    ? devProjects.find((p) => p.id === selectedId) || filtered[0] || null
    : null;

  useEffect(() => {
    if (isCreating) return;
    if (activeProject) {
      setDraft({
        project: activeProject.project || "",
        status: activeProject.status || "Not Started",
        difficulty: activeProject.difficulty || "Intermediate",
        techStack: activeProject.techStack || "",
        startDate: activeProject.startDate || "",
        endDate: activeProject.endDate || "",
        github: activeProject.github || "",
        progress: Number(activeProject.progress) || 0,
        notes: activeProject.notes || "",
        miniGoals: normalizeGoals(activeProject.miniGoals),
      });
    } else {
      setDraft(emptyDraft());
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeProject?.id, isCreating]);

  const startNewProject = () => {
    setIsCreating(true);
    setSelectedId(null);
    setDraft(emptyDraft());
    setNewGoal("");
  };

  const selectProject = (p) => {
    setIsCreating(false);
    setSelectedId(p.id);
    setDraft({
      project: p.project || "",
      status: p.status || "Not Started",
      difficulty: p.difficulty || "Intermediate",
      techStack: p.techStack || "",
      startDate: p.startDate || "",
      endDate: p.endDate || "",
      github: p.github || "",
      progress: Number(p.progress) || 0,
      notes: p.notes || "",
      miniGoals: normalizeGoals(p.miniGoals),
    });
    setNewGoal("");
  };

  const persistGoals = (nextGoals) => {
    const nextProgress = nextGoals.length > 0
      ? Math.round((nextGoals.filter((g) => g.done).length / nextGoals.length) * 100)
      : draft.progress;
    setDraft((prev) => ({ ...prev, miniGoals: nextGoals, progress: nextProgress }));
    if (!isCreating && activeProject) {
      onUpdateProject(activeProject.id, {
        miniGoals: nextGoals,
        progress: nextProgress,
      });
    }
  };

  const handleAddGoal = () => {
    const text = newGoal.trim();
    if (!text) return;
    const nextGoals = [...draft.miniGoals, { id: `${Date.now()}`, text, done: false }];
    persistGoals(nextGoals);
    setNewGoal("");
  };

  const handleToggleGoal = (id) => {
    const nextGoals = draft.miniGoals.map((g) => (g.id === id ? { ...g, done: !g.done } : g));
    persistGoals(nextGoals);
  };

  const handleDeleteGoal = (id) => {
    const nextGoals = draft.miniGoals.filter((g) => g.id !== id);
    persistGoals(nextGoals);
  };

  const handleSave = () => {
    const name = draft.project.trim() || "Untitled Project";
    const goals = normalizeGoals(draft.miniGoals);
    const payload = {
      project: name,
      status: draft.status,
      difficulty: draft.difficulty,
      techStack: draft.techStack.trim(),
      startDate: draft.startDate,
      endDate: draft.endDate,
      github: normalizeUrl(draft.github),
      progress: computeProgress(draft),
      notes: draft.notes,
      miniGoals: goals,
    };
    if (isCreating || !activeProject) {
      onAddProject(payload);
      setIsCreating(false);
      showNotif?.("Project created");
    } else {
      onUpdateProject(activeProject.id, payload);
      showNotif?.("Project saved");
    }
  };

  const handleDelete = () => {
    if (isCreating) {
      setIsCreating(false);
      return;
    }
    if (!activeProject) return;
    onDeleteProject(activeProject.id);
    setSelectedId(null);
    showNotif?.("Project deleted");
  };

  const goalsDone = draft.miniGoals.filter((g) => g.done).length;
  const pct = computeProgress(draft);
  const completedCount = devProjects.filter((p) => p.status === "Completed").length;
  const inProgressCount = devProjects.filter((p) => p.status === "In Progress").length;
  const githubHref = normalizeUrl(draft.github);

  return (
    <div className="notes-shell-page">
      <div className="notes-layout">
        {/* ── LEFT PANE: PROJECT LIST ─────────────────────────────────────── */}
        <Card className="notes-list-pane" style={{ padding: 18 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginBottom: 14 }}>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                <Code2 size={15} color="#f4f4f4" />
                <h1 style={{ fontSize: 15, fontWeight: 700, color: "#fff", margin: 0 }}>Projects</h1>
              </div>
              <div style={{ fontSize: 10, color: "#727272", marginTop: 2 }}>
                {completedCount} done · {inProgressCount} active · {devProjects.length} total
              </div>
            </div>

            <button onClick={startNewProject} className="btn-accent" style={{ padding: "7px 12px", fontSize: 11 }}>
              <Plus size={13} /> New
            </button>
          </div>

          <div className="search-box" style={{ marginBottom: 8 }}>
            <Search size={12} color="#727272" />
            <input
              placeholder="Search projects..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            style={{
              width: "100%", marginBottom: 12,
              background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)",
              borderRadius: 8, padding: "7px 10px", color: "#f4f4f4", fontSize: 11, fontFamily: "inherit",
            }}
          >
            <option value="all">All statuses</option>
            {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>

          {/* Project Cards */}
          {filtered.length === 0 ? (
            <div style={{ fontSize: 12.5, color: "rgba(244, 244, 244,0.45)", textAlign: "center", padding: "28px 8px" }}>
              {devProjects.length === 0 ? "No projects yet — click + New." : "No matching projects."}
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
              onItemSelect={(p) => selectProject(p)}
              renderItem={(p) => {
                const active = !isCreating && activeProject?.id === p.id;
                const sc = STATUS_COLORS[p.status] || "#a2a2a2";
                const goals = normalizeGoals(p.miniGoals);
                const pPct = goals.length > 0
                  ? Math.round((goals.filter((g) => g.done).length / goals.length) * 100)
                  : Math.max(0, Math.min(100, Number(p.progress) || 0));

                return (
                  <div style={{ width: "100%", minWidth: 0, textAlign: "left" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6, marginBottom: 6 }}>
                      <span style={{
                        display: "inline-flex", alignItems: "center", gap: 5,
                        fontSize: 10, fontWeight: 700, color: sc,
                        background: `${sc}18`, padding: "2px 7px", borderRadius: 999,
                      }}>
                        <span style={{ width: 5, height: 5, borderRadius: "50%", background: sc }} />
                        {p.status || "Not Started"}
                      </span>
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        {active && <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#f4f4f4" }} title="Open" />}
                        <span className="mono-num" style={{ fontSize: 10.5, fontWeight: 700, color: "rgba(244, 244, 244,0.65)" }}>
                          {pPct}%
                        </span>
                      </div>
                    </div>

                    <div style={{
                      fontSize: 13.5, fontWeight: 700, color: active ? "#f4f4f4" : "#e4e4e4", marginBottom: 4,
                      overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                    }}>
                      {p.project || "Untitled Project"}
                    </div>

                    {p.techStack && (
                      <div style={{
                        fontSize: 11.5, color: "rgba(244, 244, 244,0.52)", marginBottom: 8,
                        overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
                      }}>
                        {p.techStack}
                      </div>
                    )}

                    <ProgressBar pct={pPct} color={pPct >= 100 ? "#f4f4f4" : sc} height={4} />

                    {goals.length > 0 && (
                      <div style={{ fontSize: 10.5, color: "rgba(244, 244, 244,0.42)", marginTop: 6 }}>
                        {goals.filter((g) => g.done).length}/{goals.length} mini goals complete
                      </div>
                    )}
                  </div>
                );
              }}
            />
          )}
        </Card>

        {/* ── RIGHT PANE: PROJECT WORKSPACE ───────────────────────────────── */}
        <Card className="notes-editor-pane" style={{ padding: "26px 28px" }}>
          {!activeProject && !isCreating ? (
            <div style={{
              flex: 1, display: "flex", flexDirection: "column", alignItems: "center",
              justifyContent: "center", gap: 12, color: "#727272", minHeight: 420,
            }}>
              <Code2 size={28} color="#535353" />
              <div style={{ fontSize: 13 }}>Select a project or create one to track mini goals and progress.</div>
              <button
                onClick={startNewProject}
                style={{
                  display: "inline-flex", alignItems: "center", gap: 6,
                  padding: "8px 16px", borderRadius: 8, border: "none",
                  background: "#f4f4f4", color: "#000",
                  fontSize: 12, fontWeight: 700, fontFamily: "inherit", cursor: "pointer",
                }}
              >
                <Plus size={14} /> New Project
              </button>
            </div>
          ) : (
            <>
              {/* Toolbar */}
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: 10, flexWrap: "wrap", paddingBottom: 14,
                borderBottom: "1px solid rgba(255,255,255,0.07)", marginBottom: 16,
              }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <select
                    value={draft.status}
                    onChange={(e) => setDraft({ ...draft, status: e.target.value })}
                    style={{
                      width: 140, background: "rgba(255,255,255,0.04)",
                      border: `1px solid ${(STATUS_COLORS[draft.status] || "#727272")}55`,
                      borderRadius: 8, padding: "6px 10px", fontSize: 11.5,
                      color: STATUS_COLORS[draft.status] || "#f4f4f4", fontFamily: "inherit", fontWeight: 700,
                    }}
                  >
                    {STATUS_OPTIONS.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>

                  <select
                    value={draft.difficulty}
                    onChange={(e) => setDraft({ ...draft, difficulty: e.target.value })}
                    style={{
                      width: 130, background: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      borderRadius: 8, padding: "6px 10px", fontSize: 11.5,
                      color: DIFF_COLORS[draft.difficulty] || "#f4f4f4", fontFamily: "inherit", fontWeight: 600,
                    }}
                  >
                    {DIFFICULTY_OPTIONS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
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
                value={draft.project}
                onChange={(e) => setDraft({ ...draft, project: e.target.value })}
                placeholder="Project name..."
                style={{
                  width: "100%", background: "transparent", border: "none", outline: "none",
                  padding: "0 0 12px", fontSize: 24, fontWeight: 700, color: "#fff",
                  fontFamily: "inherit",
                }}
              />

              {/* Progress summary bar */}
              <div style={{
                padding: "14px 16px", borderRadius: 12,
                background: "rgba(255,255,255,0.03)", border: "1px solid transparent",
                marginBottom: 18,
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
                  <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "#a2a2a2" }}>
                    PROGRESS {draft.miniGoals.length > 0 ? `(FROM ${goalsDone}/${draft.miniGoals.length} MINI GOALS)` : "(MANUAL)"}
                  </span>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#f4f4f4" }}>{pct}%</span>
                </div>
                <ProgressBar pct={pct} color="#f4f4f4" height={7} />
                {draft.miniGoals.length === 0 && (
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={draft.progress}
                    onChange={(e) => setDraft({ ...draft, progress: Number(e.target.value) })}
                    style={{ width: "100%", marginTop: 10, accentColor: "#f4f4f4" }}
                  />
                )}
              </div>

              {/* Metadata grid: Tech Stack, GitHub, Dates */}
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 10, marginBottom: 18 }}>
                <MetaField icon={<Layers size={12} color="#d4d4d4" />} label="TECH STACK">
                  <input
                    value={draft.techStack}
                    onChange={(e) => setDraft({ ...draft, techStack: e.target.value })}
                    placeholder="React, Node, Firebase..."
                    style={metaInputStyle}
                  />
                </MetaField>

                <MetaField icon={<ExternalLink size={12} color="#a2a2a2" />} label="GITHUB / REPO">
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input
                      value={draft.github}
                      onChange={(e) => setDraft({ ...draft, github: e.target.value })}
                      placeholder="https://github.com/..."
                      style={{ ...metaInputStyle, flex: 1 }}
                    />
                    {githubHref && (
                      <a
                        href={githubHref}
                        target="_blank"
                        rel="noreferrer"
                        title="Open repository"
                        style={{
                          display: "inline-flex", alignItems: "center", justifyContent: "center",
                          width: 30, height: 30, borderRadius: 7,
                          background: "rgba(244, 244, 244,0.12)", color: "#d4d4d4",
                          border: "1px solid rgba(244, 244, 244,0.28)", flexShrink: 0,
                        }}
                      >
                        <ExternalLink size={12} />
                      </a>
                    )}
                  </div>
                </MetaField>

                <MetaField icon={<Calendar size={12} color="#e4e4e4" />} label="TIMELINE">
                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <input
                      type="date"
                      value={draft.startDate}
                      onChange={(e) => setDraft({ ...draft, startDate: e.target.value })}
                      style={{ ...metaInputStyle, flex: 1, minWidth: 0 }}
                    />
                    <span style={{ fontSize: 10, color: "#727272" }}>to</span>
                    <input
                      type="date"
                      value={draft.endDate}
                      onChange={(e) => setDraft({ ...draft, endDate: e.target.value })}
                      style={{ ...metaInputStyle, flex: 1, minWidth: 0 }}
                    />
                  </div>
                </MetaField>
              </div>

              {/* Mini Goals / Milestones */}
              <div style={{
                padding: "16px 18px", borderRadius: 12,
                background: "rgba(255,255,255,0.028)", border: "1px solid transparent",
                marginBottom: 18,
              }}>
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 10 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 7 }}>
                    <Target size={13} color="#f4f4f4" />
                    <span style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "#a2a2a2" }}>
                      MINI GOALS ({goalsDone}/{draft.miniGoals.length})
                    </span>
                  </div>
                </div>

                <div style={{ marginBottom: 12 }}>
                  {draft.miniGoals.length === 0 ? (
                    <div style={{ fontSize: 12, color: "rgba(244, 244, 244,0.45)", padding: "6px 2px" }}>
                      Break this project into small milestones to track progress automatically.
                    </div>
                  ) : (
                    <AnimatedList
                      items={draft.miniGoals}
                      width="100%"
                      maxHeight={260}
                      gap={6}
                      radius={10}
                      animation="slide"
                      stagger={0.025}
                      showGradients={false}
                      animateOnce
                      frame={false}
                      theme="dark"
                      onItemSelect={(g) => handleToggleGoal(g.id)}
                      renderItem={(g) => (
                        <div style={{ display: "flex", alignItems: "center", gap: 10, width: "100%", minWidth: 0 }}>
                          <button
                            onClick={(ev) => { ev.stopPropagation(); handleToggleGoal(g.id); }}
                            style={{ background: "none", border: "none", cursor: "pointer", padding: 0, display: "flex", flexShrink: 0 }}
                          >
                            {g.done
                              ? <HugeiconsIcon icon={CheckmarkCircle02Icon} size={17} color="#f4f4f4" strokeWidth={2} />
                              : <HugeiconsIcon icon={CircleIcon} size={17} color="#535353" strokeWidth={1.8} />}
                          </button>
                          <span
                            style={{
                              flex: 1, fontSize: 13, minWidth: 0,
                              color: g.done ? "rgba(244, 244, 244,0.4)" : "#f4f4f4",
                              textDecoration: g.done ? "line-through" : "none",
                            }}
                          >
                            {g.text}
                          </span>
                          <button
                            onClick={(ev) => { ev.stopPropagation(); handleDeleteGoal(g.id); }}
                            title="Remove mini goal"
                            style={{ background: "none", border: "none", cursor: "pointer", color: "rgba(244, 244, 244,0.45)", padding: 2, display: "flex", flexShrink: 0 }}
                          >
                            <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} />
                          </button>
                        </div>
                      )}
                    />
                  )}
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <input
                    value={newGoal}
                    onChange={(e) => setNewGoal(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddGoal()}
                    placeholder="Add a mini goal or milestone..."
                    style={{
                      flex: 1, background: "rgba(255,255,255,0.03)",
                      border: "1px solid rgba(255,255,255,0.08)", borderRadius: 8,
                      padding: "8px 10px", fontSize: 12, color: "#f4f4f4", fontFamily: "inherit",
                    }}
                  />
                  <button onClick={handleAddGoal} className="btn-accent-soft">
                    <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.2} /> Add
                  </button>
                </div>
              </div>

              {/* Project Brief / Notes */}
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={{ fontSize: 10, fontWeight: 700, letterSpacing: "0.06em", color: "#727272", marginBottom: 6 }}>
                  PROJECT NOTES &amp; BRIEF
                </div>
                <textarea
                  value={draft.notes}
                  onChange={(e) => setDraft({ ...draft, notes: e.target.value })}
                  placeholder="Architecture notes, requirements, ideas, or next steps..."
                  style={{
                    flex: 1, minHeight: 170, width: "100%", resize: "vertical",
                    background: "rgba(255,255,255,0.025)",
                    border: "1px solid rgba(255,255,255,0.05)",
                    borderRadius: 12, padding: "16px 18px",
                    color: "#f4f4f4", fontSize: 13.5, lineHeight: 1.78,
                    fontFamily: "inherit", outline: "none",
                  }}
                />
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

function MetaField({ icon, label, children }) {
  return (
    <div style={{
      padding: "12px 14px", borderRadius: 10,
      background: "rgba(255,255,255,0.03)", border: "1px solid transparent",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 6 }}>
        {icon}
        <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: "0.06em", color: "#727272" }}>{label}</span>
      </div>
      {children}
    </div>
  );
}

const metaInputStyle = {
  width: "100%",
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.08)",
  borderRadius: 6,
  padding: "6px 8px",
  fontSize: 11.5,
  color: "#f4f4f4",
  fontFamily: "inherit",
  outline: "none",
};
