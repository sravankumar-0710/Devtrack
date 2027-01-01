import { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Play, Pause, Square, Edit3, SkipForward, RefreshCw, Plus, X, PictureInPicture2, Settings2 } from "lucide-react";
import { Card }              from "../components/Card";
import { ManualEntryModal }  from "../components/ManualEntryModal";
import { FloatingTimer }     from "../components/FloatingTimer";
import { FloatingPomodoro }  from "../components/FloatingPomodoro";
import { useTimer }          from "../hooks/useTimer";
import { usePomodoro }       from "../hooks/usePomodoro";
import { useDocumentPiP }    from "../hooks/useDocumentPiP";
import { playAlarm }         from "../utils/sound";
import { fmt, fmtDuration, today }  from "../utils/helpers";

/**
 * TimerView — stopwatch session tracker + Pomodoro panel + manual entry.
 *
 * Props: entries, categories, projects, addEntry, showNotif
 */
export function TimerView({ entries, categories, projects, addEntry, addCategory, deleteCategory, showNotif }) {
  const [tab,           setTab]           = useState("stopwatch");
  const [showManual,    setShowManual]    = useState(false);
  const [pendingResult, setPendingResult] = useState(null);
  const [editingCats,   setEditingCats]   = useState(false);
  const [newCatName,    setNewCatName]    = useState("");
  const [newCatColor,   setNewCatColor]   = useState("#f4f4f4");

  const CAT_COLORS = ["#f4f4f4","#d4d4d4","#d4d4d4","#e4e4e4","#a2a2a2","#d4d4d4","#a2a2a2","#f4f4f4","#a2a2a2","#d4d4d4"];

  const handleAddCategory = () => {
    if (!newCatName.trim()) return;
    addCategory({ name: newCatName.trim(), color: newCatColor, icon: "BookOpen" });
    setNewCatName("");
    showNotif(`"${newCatName.trim()}" added!`);
  };

  const [showPomoSettings, setShowPomoSettings] = useState(false);

  const timer    = useTimer();
  const pomodoro = usePomodoro(undefined, (newPhase, meta = {}) => {
    playAlarm();
    if (meta.completedPhase === "work" && !meta.skipped && meta.duration > 0) {
      const categoryId = timer.sessionMeta.categoryId || categories[0]?.id || "";
      if (categoryId) {
        addEntry({
          date: today(),
          categoryId,
          duration: meta.duration,
          project: timer.sessionMeta.projectId || "",
          notes: "Pomodoro focus session",
          manual: false,
        });
        showNotif?.("Focus session complete and logged — take a break!");
        return;
      }
    }
    const msg = newPhase === "work" ? "Break's over — back to focus!" : "Focus session done — take a break!";
    showNotif?.(msg);
  });
  const phaseColors = { work: "#d4d4d4", shortBreak: "#f4f4f4", longBreak: "#d4d4d4" };
  const phaseLabels = { work: "FOCUS", shortBreak: "SHORT BREAK", longBreak: "LONG BREAK" };

  // ── stopwatch handlers ──────────────────────────────────────────────────────
  const handleStart = () => {
    if (!timer.sessionMeta.categoryId) {
      showNotif("Please pick a category first", "error");
      return;
    }
    timer.start({ categoryId: timer.sessionMeta.categoryId, projectId: timer.sessionMeta.projectId });
  };

  const handleStop = () => {
    const result = timer.stop();
    if (result && result.duration > 0) setPendingResult(result);
    stopwatchPip.close();
  };

  // ── pop-out floating timer ──────────────────────────────────────────────────
  const stopwatchPip = useDocumentPiP();
  const currentCategoryLabel = categories.find((c) => c.id === timer.sessionMeta.categoryId)?.name;

  const handlePopOut = async () => {
    const win = await stopwatchPip.open({ width: 260, height: 160 });
    if (!win) {
      showNotif("Enable pop-ups for DevTrack to use the floating timer", "error");
      return;
    }
    let mountEl = win.document.getElementById("pip-root");
    if (!mountEl) {
      mountEl = win.document.createElement("div");
      mountEl.id = "pip-root";
      mountEl.style.height = "100vh";
      win.document.body.appendChild(mountEl);
    }
    if (!stopwatchPip.hasRoot()) stopwatchPip.setRoot(createRoot(mountEl));
  };

  // Keep the floating window's contents in sync with the live timer
  useEffect(() => {
    if (!stopwatchPip.pipWindow || !stopwatchPip.hasRoot()) return;
    stopwatchPip.renderIntoRoot(
      <FloatingTimer
        elapsedLabel={fmt(timer.elapsed)}
        isRunning={timer.isRunning}
        categoryLabel={currentCategoryLabel}
        onStop={() => { handleStop(); }}
        onReturn={() => stopwatchPip.close()}
      />
    );
  }, [timer.elapsed, timer.isRunning, currentCategoryLabel, stopwatchPip.pipWindow]);

  // ── pop-out floating pomodoro ───────────────────────────────────────────────
  const pomodoroPip = useDocumentPiP();

  const handlePopOutPomodoro = async () => {
    const win = await pomodoroPip.open({ width: 240, height: 180 });
    if (!win) {
      showNotif("Enable pop-ups for DevTrack to use the floating timer", "error");
      return;
    }
    let mountEl = win.document.getElementById("pip-root");
    if (!mountEl) {
      mountEl = win.document.createElement("div");
      mountEl.id = "pip-root";
      mountEl.style.height = "100vh";
      win.document.body.appendChild(mountEl);
    }
    if (!pomodoroPip.hasRoot()) pomodoroPip.setRoot(createRoot(mountEl));
  };

  useEffect(() => {
    if (!pomodoroPip.pipWindow || !pomodoroPip.hasRoot()) return;
    pomodoroPip.renderIntoRoot(
      <FloatingPomodoro
        timeLabel={fmt(pomodoro.timeLeft)}
        phaseLabel={phaseLabels[pomodoro.phase]}
        phaseColor={phaseColors[pomodoro.phase]}
        isRunning={pomodoro.isRunning}
        onToggle={() => (pomodoro.isRunning ? pomodoro.pause() : pomodoro.start())}
        onSkip={pomodoro.skip}
        onReturn={() => pomodoroPip.close()}
      />
    );
  }, [pomodoro.timeLeft, pomodoro.isRunning, pomodoro.phase, pomodoroPip.pipWindow]);

  const handleConfirm = () => {
    if (!pendingResult) return;
    const { projectId, ...rest } = pendingResult;
    addEntry({ date: today(), ...rest, project: projectId || "", manual: false });
    setPendingResult(null);
  };

  const todayTotal = entries.filter((e) => e.date === today()).reduce((a, b) => a + b.duration, 0);

  return (
    <div style={{ padding: 28, maxWidth: 900, margin: "0 auto" }}>
      {/* Tabs */}
      <div style={{ display: "flex", gap: 8, marginBottom: 24 }}>
        {[
          { id: "stopwatch", label: "Stopwatch" },
          { id: "pomodoro",  label: "Pomodoro"  },
        ].map(({ id, label }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            style={{
              padding:      "8px 18px",
              borderRadius: 8,
              cursor:       "pointer",
              fontFamily:   "inherit",
              fontSize:     12,
              fontWeight:   700,
              letterSpacing: "0.04em",
              background:   tab === id ? "rgba(244, 244, 244,0.15)" : "rgba(255,255,255,0.03)",
              color:        tab === id ? "#f4f4f4" : "#727272",
              border:       `1px solid ${tab === id ? "rgba(244, 244, 244,0.3)" : "rgba(255,255,255,0.07)"}`,
              transition:   "all 0.2s",
            }}
          >
            {label}
          </button>
        ))}
        <button
          onClick={() => setShowManual(true)}
          style={{
            marginLeft:   "auto",
            padding:      "8px 18px",
            borderRadius: 8,
            border:       "1px solid rgba(255,255,255,0.1)",
            cursor:       "pointer",
            fontFamily:   "inherit",
            fontSize:     12,
            fontWeight:   700,
            background:   "rgba(255,255,255,0.03)",
            color:        "#a2a2a2",
            display:      "flex",
            alignItems:   "center",
            gap:          6,
          }}
        >
          <Edit3 size={13} /> Manual Entry
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 340px", gap: 20 }}>

        {/* MAIN TIMER PANEL */}
        {tab === "stopwatch" ? (
          <Card style={{ textAlign: "center", padding: 40 }}>
            {/* Category picker */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8, marginBottom:10 }}>
                <div style={{ fontSize:10, color:"#727272", letterSpacing:"0.08em", fontWeight:700 }}>ACTIVITY</div>
                {!timer.isRunning && (
                  <button
                    onClick={() => setEditingCats((e) => !e)}
                    style={{ background:"transparent", border:`1px solid ${editingCats?"rgba(244, 244, 244,0.4)":"rgba(255,255,255,0.1)"}`, borderRadius:6, padding:"2px 8px", color:editingCats?"#f4f4f4":"#535353", cursor:"pointer", fontSize:10, fontFamily:"inherit", fontWeight:700 }}
                  >
                    {editingCats ? "✓ DONE" : "✎ EDIT"}
                  </button>
                )}
              </div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:8, justifyContent:"center" }}>
                {categories.map((c) => (
                  <div key={c.id} style={{ position:"relative", display:"inline-flex", alignItems:"center" }}>
                    <button
                      onClick={() => !timer.isRunning && !editingCats && timer.setSessionMeta((p) => ({ ...p, categoryId: c.id }))}
                      style={{
                        padding:      editingCats ? "6px 28px 6px 14px" : "6px 14px",
                        borderRadius: 20,
                        border:       `1px solid ${timer.sessionMeta.categoryId === c.id ? c.color : "rgba(255,255,255,0.1)"}`,
                        background:   timer.sessionMeta.categoryId === c.id ? `${c.color}22` : "transparent",
                        color:        timer.sessionMeta.categoryId === c.id ? c.color : "#727272",
                        cursor:       (timer.isRunning || editingCats) ? "default" : "pointer",
                        fontSize:     12, fontFamily:"inherit", fontWeight:600, transition:"all 0.15s",
                      }}
                    >
                      {c.name}
                    </button>
                    {editingCats && (
                      <button
                        onClick={() => {
                          if (categories.length <= 1) { showNotif("Need at least 1 category", "error"); return; }
                          if (timer.sessionMeta.categoryId === c.id) timer.setSessionMeta((p) => ({ ...p, categoryId: "" }));
                          deleteCategory(c.id);
                          showNotif(`"${c.name}" removed`);
                        }}
                        style={{
                          position:"absolute", right:6, top:"50%", transform:"translateY(-50%)",
                          background:"rgba(244, 244, 244,0.2)", border:"none", borderRadius:"50%",
                          width:16, height:16, display:"flex", alignItems:"center", justifyContent:"center",
                          cursor:"pointer", padding:0, color:"#d4d4d4",
                        }}
                      >
                        <X size={10} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Add new category inline */}
              {editingCats && (
                <div style={{ marginTop:14, display:"flex", gap:8, alignItems:"center", justifyContent:"center", flexWrap:"wrap" }}>
                  <input
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && handleAddCategory()}
                    placeholder="New activity name…"
                    style={{ background:"rgba(255,255,255,0.06)", border:"1px solid rgba(255,255,255,0.12)", borderRadius:8, padding:"6px 12px", color:"#f4f4f4", fontSize:12, fontFamily:"inherit", outline:"none", width:180 }}
                  />
                  <div style={{ display:"flex", gap:4 }}>
                    {CAT_COLORS.map((col) => (
                      <div key={col} onClick={() => setNewCatColor(col)} style={{ width:18, height:18, borderRadius:"50%", background:col, cursor:"pointer", border: newCatColor===col?"2px solid #fff":"2px solid transparent", transition:"border 0.1s" }} />
                    ))}
                  </div>
                  <button onClick={handleAddCategory} style={{ background:"rgba(244, 244, 244,0.15)", border:"1px solid rgba(244, 244, 244,0.3)", borderRadius:8, padding:"6px 12px", color:"#f4f4f4", cursor:"pointer", fontSize:12, fontFamily:"inherit", fontWeight:700, display:"flex", alignItems:"center", gap:4 }}>
                    <Plus size={12} /> ADD
                  </button>
                </div>
              )}
            </div>

            {/* Project picker */}
            <div style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 10, color: "#727272", letterSpacing: "0.08em", marginBottom: 8, fontWeight: 700 }}>
                PROJECT (OPTIONAL)
              </div>
              <select
                value={timer.sessionMeta.projectId || ""}
                onChange={(e) => !timer.isRunning && timer.setSessionMeta((p) => ({ ...p, projectId: e.target.value }))}
                disabled={timer.isRunning}
                style={{
                  background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.08)",
                  borderRadius: 8, color: "#f4f4f4", fontFamily: "inherit", fontSize: 13,
                  padding: "8px 12px", width: "60%", outline: "none",
                  cursor: timer.isRunning ? "default" : "pointer",
                }}
              >
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            {/* Clock display */}
            <div
              style={{
                fontSize:      72,
                fontWeight:    700,
                color:         timer.isRunning ? "#f4f4f4" : "#fff",
                letterSpacing: "-0.02em",
                lineHeight:    1,
                marginBottom:  32,
                fontVariantNumeric: "tabular-nums",
                transition:    "color 0.3s",
              }}
            >
              {fmt(timer.elapsed)}
            </div>

            {/* Controls */}
            <div style={{ display: "flex", gap: 12, justifyContent: "center" }}>
              {!timer.isRunning ? (
                <ActionBtn color="#f4f4f4" onClick={handleStart}>
                  <Play size={18} fill="#000" /> START
                </ActionBtn>
              ) : (
                <>
                  <ActionBtn color="#d4d4d4" onClick={handleStop}>
                    <Square size={16} fill="#000" /> STOP
                  </ActionBtn>
                  <button
                    onClick={handlePopOut}
                    title="Pop out into a floating window"
                    style={{
                      display: "flex", alignItems: "center", gap: 8,
                      padding: "0 20px", height: 48, borderRadius: 10,
                      border: "1px solid rgba(255,255,255,0.12)", background: "transparent",
                      color: "#a2a2a2", fontWeight: 700, fontSize: 13, cursor: "pointer",
                    }}
                  >
                    <PictureInPicture2 size={16} /> POP OUT
                  </button>
                </>
              )}
            </div>

            {/* Notes (while running) */}
            {timer.isRunning && (
              <textarea
                placeholder="Add notes about this session…"
                value={timer.sessionMeta.notes}
                onChange={(e) => timer.setNotes(e.target.value)}
                rows={3}
                style={{
                  marginTop:  24,
                  width:      "100%",
                  background: "rgba(255,255,255,0.04)",
                  border:     "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8,
                  padding:    "10px 12px",
                  color:      "#f4f4f4",
                  fontSize:   13,
                  fontFamily: "inherit",
                  resize:     "none",
                  outline:    "none",
                }}
              />
            )}

            {/* Confirm save */}
            {pendingResult && (
              <div
                style={{
                  marginTop:    24,
                  padding:      "16px 20px",
                  background:   "rgba(244, 244, 244,0.08)",
                  border:       "1px solid rgba(244, 244, 244,0.2)",
                  borderRadius: 10,
                  textAlign:    "left",
                }}
              >
                <div style={{ fontSize: 11, color: "#f4f4f4", fontWeight: 700, marginBottom: 8 }}>SAVE SESSION?</div>
                <div style={{ fontSize: 13, color: "#a2a2a2", marginBottom: 12 }}>
                  Duration: <strong style={{ color: "#fff" }}>{fmtDuration(pendingResult.duration)}</strong>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                  <ActionBtn color="#f4f4f4" onClick={handleConfirm} small>✓ SAVE</ActionBtn>
                  <ActionBtn color="#535353" onClick={() => setPendingResult(null)} small>DISCARD</ActionBtn>
                </div>
              </div>
            )}
          </Card>
        ) : (
          /* POMODORO */
          <Card style={{ textAlign: "center", padding: 40, position: "relative" }}>
            <button
              onClick={() => setShowPomoSettings((s) => !s)}
              title="Change focus/break durations"
              style={{
                position: "absolute", top: 16, right: 16,
                display: "flex", alignItems: "center", justifyContent: "center",
                width: 32, height: 32, borderRadius: 8,
                border: "1px solid rgba(255,255,255,0.1)",
                background: showPomoSettings ? "rgba(244, 244, 244,0.12)" : "transparent",
                color: showPomoSettings ? "#f4f4f4" : "#727272", cursor: "pointer",
              }}
            >
              <Settings2 size={15} />
            </button>

            {showPomoSettings && (
              <div style={{
                display: "flex", gap: 16, justifyContent: "center", marginBottom: 28,
                padding: "14px 16px", borderRadius: 10,
                background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)",
              }}>
                {[
                  { key: "work",       label: "FOCUS" },
                  { key: "shortBreak", label: "SHORT BREAK" },
                  { key: "longBreak",  label: "LONG BREAK" },
                ].map(({ key, label }) => (
                  <div key={key} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 9, color: "#727272", fontWeight: 700, letterSpacing: "0.05em" }}>{label}</span>
                    <input
                      type="number"
                      min={1}
                      max={180}
                      disabled={pomodoro.isRunning}
                      value={Math.round(pomodoro.settings[key] / 60)}
                      onChange={(e) => {
                        const mins = Math.max(1, Number(e.target.value) || 1);
                        pomodoro.updateSettings({ [key]: mins * 60 });
                      }}
                      style={{
                        width: 56, textAlign: "center", padding: "6px 4px",
                        borderRadius: 6, border: "1px solid rgba(255,255,255,0.12)",
                        background: "rgba(255,255,255,0.04)", color: "#fff",
                        fontSize: 13, fontWeight: 700, fontFamily: "inherit",
                      }}
                    />
                    <span style={{ fontSize: 9, color: "#404040" }}>min</span>
                  </div>
                ))}
              </div>
            )}

            <div style={{ fontSize: 10, color: "#727272", letterSpacing: "0.08em", marginBottom: 8, fontWeight: 700 }}>
              {phaseLabels[pomodoro.phase]}
            </div>
            <div
              style={{
                fontSize:    72,
                fontWeight:  700,
                color:       phaseColors[pomodoro.phase],
                letterSpacing: "-0.02em",
                lineHeight:  1,
                marginBottom: 20,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {fmt(pomodoro.timeLeft)}
            </div>

            {/* Cycle progress — 4 focus sessions per long break */}
            <div style={{ display: "flex", gap: 6, justifyContent: "center", marginBottom: 12 }}>
              {(() => {
                const filled = pomodoro.sessionCount === 0 ? 0 : ((pomodoro.sessionCount - 1) % 4) + 1;
                return [0, 1, 2, 3].map((i) => (
                  <div key={i} style={{
                    width: 8, height: 8, borderRadius: "50%",
                    background: i < filled ? "#f4f4f4" : "rgba(255,255,255,0.08)",
                  }} />
                ));
              })()}
            </div>

            <div style={{ fontSize: 12, color: "#727272", marginBottom: 20 }}>
              Sessions completed: <strong style={{ color: "#fff" }}>{pomodoro.sessionCount}</strong>
            </div>

            {/* Category & project context for Pomodoro auto-logging */}
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap", marginBottom: 22 }}>
              <select
                value={timer.sessionMeta.categoryId || ""}
                onChange={(e) => timer.setSessionMeta((p) => ({ ...p, categoryId: e.target.value }))}
                style={{
                  background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8, color: "#f4f4f4", fontFamily: "inherit", fontSize: 12,
                  padding: "7px 10px", minWidth: 150, width: "auto", outline: "none", cursor: "pointer",
                }}
              >
                <option value="">Activity ({categories[0]?.name || "default"})</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>

              <select
                value={timer.sessionMeta.projectId || ""}
                onChange={(e) => timer.setSessionMeta((p) => ({ ...p, projectId: e.target.value }))}
                style={{
                  background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 8, color: "#f4f4f4", fontFamily: "inherit", fontSize: 12,
                  padding: "7px 10px", minWidth: 150, width: "auto", outline: "none", cursor: "pointer",
                }}
              >
                <option value="">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>

            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
              {!pomodoro.isRunning ? (
                <ActionBtn color={phaseColors[pomodoro.phase]} onClick={pomodoro.start}>
                  <Play size={18} fill="#000" /> START
                </ActionBtn>
              ) : (
                <ActionBtn color="#e4e4e4" onClick={pomodoro.pause}>
                  <Pause size={16} fill="#000" /> PAUSE
                </ActionBtn>
              )}
              <ActionBtn color="#535353" onClick={pomodoro.skip} small>
                <SkipForward size={14} /> SKIP
              </ActionBtn>
              <ActionBtn color="#535353" onClick={pomodoro.reset} small>
                <RefreshCw size={14} /> RESET
              </ActionBtn>
              <button
                onClick={handlePopOutPomodoro}
                title="Pop out into a floating window"
                style={{
                  display: "flex", alignItems: "center", gap: 8,
                  padding: "0 16px", height: 40, borderRadius: 8,
                  border: "1px solid rgba(255,255,255,0.12)", background: "transparent",
                  color: "#a2a2a2", fontWeight: 700, fontSize: 11, cursor: "pointer",
                }}
              >
                <PictureInPicture2 size={14} /> POP OUT
              </button>
            </div>
          </Card>
        )}

        {/* SIDEBAR: today's log */}
        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <Card>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "#727272", marginBottom: 12 }}>
              TODAY'S LOG
            </div>
            <div style={{ fontSize: 22, fontWeight: 700, color: "#fff", marginBottom: 4 }}>
              {fmtDuration(todayTotal)}
            </div>
            <div style={{ fontSize: 11, color: "#535353" }}>
              {entries.filter((e) => e.date === today()).length} sessions
            </div>
          </Card>

          <Card style={{ flex: 1, overflow: "hidden" }}>
            <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: "0.08em", color: "#727272", marginBottom: 12 }}>
              RECENT
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 360, overflowY: "auto" }}>
              {entries
                .filter((e) => e.date === today())
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .map((e) => {
                  const cat = categories.find((c) => c.id === e.categoryId);
                  const addedAt = e.createdAt ? (() => {
                    const d = new Date(e.createdAt);
                    return `${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
                  })() : null;
                  return (
                    <div key={e.id} style={{ display:"flex", alignItems:"center", gap:10, padding:"8px 10px", borderRadius:8, background:"rgba(255,255,255,0.02)" }}>
                      <div style={{ width:8, height:8, borderRadius:"50%", background:cat?.color||"#535353", flexShrink:0 }} />
                      <span style={{ fontSize:12, color:"#a2a2a2", flex:1 }}>{cat?.name}</span>
                      <div style={{ display:"flex", flexDirection:"column", alignItems:"flex-end", gap:1 }}>
                        {addedAt && <span style={{ fontSize:10, color:"#404040", fontWeight:700 }}>{addedAt}</span>}
                        <span style={{ fontSize:12, fontWeight:700, color:"#fff" }}>{fmtDuration(e.duration)}</span>
                      </div>
                    </div>
                  );
                })}
              {entries.filter((e) => e.date === today()).length === 0 && (
                <span style={{ fontSize: 12, color: "#535353" }}>No sessions yet today</span>
              )}
            </div>
          </Card>
        </div>
      </div>

      {showManual && (
        <ManualEntryModal
          categories={categories}
          projects={projects}
          onSave={addEntry}
          onClose={() => setShowManual(false)}
        />
      )}
    </div>
  );
}

function ActionBtn({ children, color, onClick, small = false }) {
  return (
    <button
      onClick={onClick}
      style={{
        background:    `${color}22`,
        border:        `1px solid ${color}55`,
        borderRadius:  8,
        color,
        padding:       small ? "7px 14px" : "12px 28px",
        cursor:        "pointer",
        display:       "flex",
        alignItems:    "center",
        gap:           6,
        fontSize:      small ? 11 : 13,
        fontFamily:    "inherit",
        fontWeight:    700,
        letterSpacing: "0.05em",
        transition:    "all 0.15s",
      }}
    >
      {children}
    </button>
  );
}