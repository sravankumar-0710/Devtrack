import { useState, useRef } from "react";
import { Plus, Check, Download, Upload, Trash2, AlertTriangle, Database, Shield, Bell, BellOff, PanelLeft, PanelBottom, Pin, CalendarDays, RotateCcw, Sun, Moon } from "lucide-react";
import { Card } from "../components/Card";
import { PRESET_CATEGORIES, PRESET_PROJECTS, DEFAULT_GOALS } from "../data/constants";
import { fmtDuration } from "../utils/helpers";
import { todayDayNum } from "../data/curriculum365";

const DAYS_FULL  = ["Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function todayIsoLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function SettingsView({
  entries, categories, projects, goals, activityGoals,
  setGoals,
  addActivityGoal, updateActivityGoal, deleteActivityGoal,
  showNotif, onRestore, navMode = "dock", setNavMode,
  dockPinned = false, setDockPinned,
  sidebarPinned = false, setSidebarPinned,
  theme = "dark", toggleTheme,
  planStartDate, updatePlanStartDate,
}) {
  return (
    <div className="page-shell" style={{ display:"flex", flexDirection:"column", gap:24 }}>
      <div className="page-header" style={{ marginBottom: 0 }}>
        <div>
          <h1 className="page-title">Settings</h1>
          <div style={{ fontSize: 12, color: "var(--text-muted)", marginTop: 3 }}>
            Navigation layout, 365-day plan schedule, goals, and backups
          </div>
        </div>
      </div>
      {setNavMode && (
        <NavigationSection
          navMode={navMode}
          setNavMode={setNavMode}
          dockPinned={dockPinned}
          setDockPinned={setDockPinned}
          sidebarPinned={sidebarPinned}
          setSidebarPinned={setSidebarPinned}
          theme={theme}
          toggleTheme={toggleTheme}
          showNotif={showNotif}
        />
      )}
      {updatePlanStartDate && (
        <PlanScheduleSection
          planStartDate={planStartDate}
          updatePlanStartDate={updatePlanStartDate}
          showNotif={showNotif}
        />
      )}
      <DataSection entries={entries} categories={categories} projects={projects} goals={goals} onRestore={onRestore} showNotif={showNotif} />
      <GoalsSection goals={goals} setGoals={setGoals} showNotif={showNotif} />
      <ActivityGoalsSection
        activityGoals={activityGoals} categories={categories}
        addActivityGoal={addActivityGoal} updateActivityGoal={updateActivityGoal} deleteActivityGoal={deleteActivityGoal}
        showNotif={showNotif}
      />
    </div>
  );
}

function NavigationSection({ navMode, setNavMode, dockPinned, setDockPinned, sidebarPinned, setSidebarPinned, theme, toggleTheme, showNotif }) {
  const [lightWarnOpen, setLightWarnOpen] = useState(false);
  const options = [
    {
      id: "dock",
      title: "Bottom Dock",
      desc: "Auto-hiding magnifying dock along the bottom edge. Maximum screen width for content.",
      icon: PanelBottom,
    },
    {
      id: "sidebar",
      title: "Aside Sidebar",
      desc: "Retractable left navigation rail with grouped links and pinned daily goal card.",
      icon: PanelLeft,
    },
  ];

  const handleSelect = (id) => {
    if (id === navMode) return;
    setNavMode(id);
    showNotif?.(id === "sidebar" ? "Switched to Aside Sidebar" : "Switched to Bottom Dock", "info");
  };

  return (
    <Card>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:16 }}>
        <PanelLeft size={16} color="#f4f4f4" />
        <SectionTitle style={{ marginBottom:0 }}>NAVIGATION LAYOUT</SectionTitle>
      </div>
      <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fit, minmax(240px, 1fr))", gap:12 }}>
        {options.map(({ id, title, desc, icon: Icon }) => {
          const active = navMode === id;
          return (
            <button
              key={id}
              onClick={() => handleSelect(id)}
              style={{
                position:"relative",
                display:"flex",
                alignItems:"flex-start",
                gap:12,
                padding:"15px 16px",
                borderRadius:12,
                cursor:"pointer",
                textAlign:"left",
                fontFamily:"inherit",
                background: active
                  ? "linear-gradient(180deg, rgba(127,29,29,0.22) 0%, rgba(16,16,16,0.9) 100%)"
                  : "rgba(255,255,255,0.025)",
                border: active
                  ? "1px solid rgba(220,38,38,0.5)"
                  : "1px solid rgba(255,255,255,0.07)",
                boxShadow: active ? "0 0 0 1px rgba(153,27,27,0.22)" : "none",
                transition:"all 0.16s ease",
              }}
            >
              <span style={{
                width:34, height:34, borderRadius:9, flexShrink:0,
                display:"flex", alignItems:"center", justifyContent:"center",
                background: active ? "var(--red-deep)" : "rgba(255,255,255,0.05)",
                border: active ? "1px solid var(--red-crimson)" : "1px solid rgba(255,255,255,0.08)",
                color: active ? "var(--red-rose)" : "#a3a3a3",
              }}>
                <Icon size={16} />
              </span>
              <span style={{ flex:1, minWidth:0 }}>
                <span style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:8, marginBottom:4 }}>
                  <span style={{ fontSize:13.5, fontWeight:700, color:"#ffffff" }}>{title}</span>
                  {active && (
                    <span style={{ fontSize:9.5, fontWeight:700, letterSpacing:"0.06em", color:"var(--red-rose)", background:"var(--red-deep)", border:"1px solid var(--red-crimson)", padding:"2px 7px", borderRadius:999 }}>
                      ACTIVE
                    </span>
                  )}
                </span>
                <span style={{ display:"block", fontSize:12, color:"#8c8c8c", lineHeight:1.45 }}>
                  {desc}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {navMode === "dock" && setDockPinned && (
        <div style={{
          display:"flex", alignItems:"center", justifyContent:"space-between", gap:12,
          marginTop:14, padding:"12px 14px", borderRadius:10,
          background:"rgba(255,255,255,0.025)", border:"1px solid rgba(255,255,255,0.06)",
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <Pin size={14} color={dockPinned ? "var(--red-rose)" : "var(--text-secondary)"} />
            <div>
              <div style={{ fontSize:13, fontWeight:600, color:"#f4f4f4" }}>Pin Bottom Dock</div>
              <div style={{ fontSize:11.5, color:"var(--text-muted)" }}>Keep the dock always visible instead of auto-hiding</div>
            </div>
          </div>
          <button
            onClick={() => {
              const next = !dockPinned;
              setDockPinned(next);
              showNotif?.(next ? "Dock pinned" : "Dock set to auto-hide", "info");
            }}
            style={{
              padding:"6px 14px", borderRadius:8, cursor:"pointer", fontSize:11.5, fontWeight:700, fontFamily:"inherit",
              background: dockPinned ? "var(--red-deep)" : "rgba(255,255,255,0.05)",
              border: dockPinned ? "1px solid var(--red-crimson)" : "1px solid rgba(255,255,255,0.1)",
              color: dockPinned ? "var(--red-rose)" : "#e5e5e5",
            }}
          >
            {dockPinned ? "PINNED" : "AUTO-HIDE"}
          </button>
        </div>
      )}

      {navMode === "sidebar" && setSidebarPinned && (
        <div style={{
          display:"flex", alignItems:"center", justifyContent:"space-between", gap:12,
          marginTop:14, padding:"12px 14px", borderRadius:10,
          background:"rgba(255,255,255,0.025)", border:"1px solid rgba(255,255,255,0.06)",
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <Pin size={14} color={sidebarPinned ? "var(--red-rose)" : "var(--text-secondary)"} />
            <div>
              <div style={{ fontSize:13, fontWeight:600, color:"#f4f4f4" }}>Pin Aside Sidebar</div>
              <div style={{ fontSize:11.5, color:"var(--text-muted)" }}>Keep the sidebar docked open instead of auto-hiding at the left edge</div>
            </div>
          </div>
          <button
            onClick={() => {
              const next = !sidebarPinned;
              setSidebarPinned(next);
              showNotif?.(next ? "Sidebar pinned" : "Sidebar set to auto-hide", "info");
            }}
            style={{
              padding:"6px 14px", borderRadius:8, cursor:"pointer", fontSize:11.5, fontWeight:700, fontFamily:"inherit",
              background: sidebarPinned ? "var(--red-deep)" : "rgba(255,255,255,0.05)",
              border: sidebarPinned ? "1px solid var(--red-crimson)" : "1px solid rgba(255,255,255,0.1)",
              color: sidebarPinned ? "var(--red-rose)" : "#e5e5e5",
            }}
          >
            {sidebarPinned ? "PINNED" : "AUTO-HIDE"}
          </button>
        </div>
      )}

      {toggleTheme && (
        <div style={{
          display:"flex", alignItems:"center", justifyContent:"space-between", gap:12,
          marginTop:14, padding:"12px 14px", borderRadius:10,
          background:"rgba(255,255,255,0.025)", border:"1px solid rgba(255,255,255,0.06)",
        }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            {theme === "light" ? <Sun size={14} color="var(--red-rose)" /> : <Moon size={14} color="var(--text-secondary)" />}
            <div>
              <div style={{ fontSize:13, fontWeight:600, color:"#f4f4f4" }}>Appearance</div>
              <div style={{ fontSize:11.5, color:"var(--text-muted)" }}>Negative light mode flips black &amp; white while keeping studio red &amp; photo colors</div>
            </div>
          </div>
          <div style={{ position:"relative" }}>
            <button
              onClick={() => {
                if (theme === "dark") setLightWarnOpen((v) => !v);
                else { setLightWarnOpen(false); toggleTheme(); }
              }}
              style={{
                padding:"6px 14px", borderRadius:8, cursor:"pointer", fontSize:11.5, fontWeight:700, fontFamily:"inherit",
                background: theme === "light" ? "var(--red-deep)" : "rgba(255,255,255,0.05)",
                border: theme === "light" ? "1px solid var(--red-crimson)" : "1px solid rgba(255,255,255,0.1)",
                color: theme === "light" ? "var(--red-rose)" : "#e5e5e5",
              }}
            >
              {theme === "light" ? "LIGHT" : "DARK"}
            </button>

            {lightWarnOpen && (
              <div className="theme-warn-popover" role="dialog" aria-label="Light mode warning">
                <div style={{ fontSize: 12.5, fontWeight: 600, color: "#ffffff", lineHeight: 1.4, marginBottom: 10 }}>
                  Your eyes are about to file a complaint.
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button
                    onClick={() => setLightWarnOpen(false)}
                    style={{
                      flex: 1, padding: "6px 8px", borderRadius: 8, cursor: "pointer",
                      background: "#262626", border: "1px solid #3f3f3f", color: "#e5e5e5",
                      fontSize: 11.5, fontWeight: 600, fontFamily: "inherit",
                    }}
                  >
                    No thanks
                  </button>
                  <button
                    onClick={() => { setLightWarnOpen(false); toggleTheme(); }}
                    style={{
                      flex: 1, padding: "6px 8px", borderRadius: 8, cursor: "pointer",
                      background: "var(--red-deep)", border: "1px solid var(--red-crimson)", color: "var(--red-rose)",
                      fontSize: 11.5, fontWeight: 700, fontFamily: "inherit",
                    }}
                  >
                    Do it
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Card>
  );
}

function PlanScheduleSection({ planStartDate, updatePlanStartDate, showNotif }) {
  const [dateVal, setDateVal] = useState(planStartDate || todayIsoLocal());
  const [confirmReset, setConfirmReset] = useState(false);
  const currentDay = todayDayNum(planStartDate);
  const clamped = Math.max(1, Math.min(365, currentDay));

  const saveDate = async () => {
    const ok = await updatePlanStartDate(dateVal);
    if (ok) showNotif?.(`Plan start date set to ${dateVal}`);
  };

  const restartToday = async () => {
    const iso = todayIsoLocal();
    setDateVal(iso);
    const ok = await updatePlanStartDate(iso);
    setConfirmReset(false);
    if (ok) showNotif?.("365-day plan restarted at Day 1 (today)");
  };

  return (
    <Card>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", gap:12, flexWrap:"wrap", marginBottom:16 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <CalendarDays size={16} color="#f4f4f4" />
          <SectionTitle style={{ marginBottom:0 }}>365-DAY PLAN SCHEDULE</SectionTitle>
        </div>
        <span className="mono-num" style={{ fontSize:11, fontWeight:700, color:"var(--red-rose)", background:"var(--red-deep)", border:"1px solid var(--red-crimson)", padding:"3px 10px", borderRadius:999 }}>
          DAY {clamped} OF 365
        </span>
      </div>

      <div style={{ display:"flex", alignItems:"flex-end", gap:12, flexWrap:"wrap" }}>
        <Field label="PLAN START DATE" style={{ flex:"0 1 210px" }}>
          <input
            type="date"
            value={dateVal}
            onChange={(e) => setDateVal(e.target.value)}
            style={{ background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:8, padding:"8px 12px", color:"#f4f4f4", fontSize:13, fontFamily:"inherit", width:"100%", outline:"none" }}
          />
        </Field>
        <button onClick={saveDate} style={addBtnStyle("#f4f4f4")}>
          <Check size={13} /> UPDATE DATE
        </button>
        {!confirmReset ? (
          <button
            onClick={() => setConfirmReset(true)}
            className="btn-danger-ghost"
            style={{ display:"inline-flex", alignItems:"center", gap:6, cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:11.5 }}
          >
            <RotateCcw size={13} /> SHIFT START TO TODAY
          </button>
        ) : (
          <div style={{ display:"flex", alignItems:"center", gap:8 }}>
            <button onClick={restartToday} className="btn-danger-ghost" style={{ cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:11.5 }}>
              Confirm Day 1 = Today
            </button>
            <button onClick={() => setConfirmReset(false)} style={{ background:"transparent", border:"1px solid rgba(255,255,255,0.1)", borderRadius:8, padding:"8px 12px", color:"var(--text-secondary)", cursor:"pointer", fontSize:11.5, fontFamily:"inherit" }}>
              Cancel
            </button>
          </div>
        )}
      </div>

      <div style={{ marginTop:12, fontSize:12, color:"var(--text-muted)", lineHeight:1.55 }}>
        Taking a break or starting fresh? Shifting your start date keeps your completed tasks intact and aligns Day 1 with today.
      </div>
    </Card>
  );
}

function DataSection({ entries, categories, projects, goals, onRestore, showNotif }) {
  const [confirmClear, setConfirmClear] = useState(false);
  const fileInputRef = useRef(null);

  const dataSize = (() => {
    const bytes = new Blob([JSON.stringify({ entries, categories, projects, goals })]).size;
    return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
  })();

  const lastAutoBackup = localStorage.getItem("devtrack-last-auto-backup") || "Never";

  const handleExportJSON = () => {
    const backup = { version: 1, exportedAt: new Date().toISOString(), entries, categories, projects, goals };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `devtrack-backup-${new Date().toISOString().slice(0,10)}.json`;
    a.click();
    showNotif("Backup downloaded!");
  };

  const handleExportCSV = () => {
    const rows = [["Date","Category","Duration (h)","Duration (min)","Project","Notes","Type"]];
    [...entries].sort((a,b) => new Date(a.date) - new Date(b.date)).forEach((e) => {
      const cat  = categories.find((c) => c.id === e.categoryId);
      const proj = projects.find((p) => p.id === e.project);
      rows.push([
        e.date, cat?.name || "",
        (e.duration/3600).toFixed(2),
        Math.round(e.duration/60),
        proj?.name || "",
        `"${(e.notes||"").replace(/"/g,'""')}"`,
        e.manual ? "manual" : "timer",
      ]);
    });
    const blob = new Blob([rows.map(r=>r.join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `devtrack-sessions-${new Date().toISOString().slice(0,10)}.csv`;
    a.click();
    showNotif("CSV exported!");
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const backup = JSON.parse(evt.target.result);
        if (!backup.entries || !backup.categories) { showNotif("Invalid backup file", "error"); return; }
        onRestore(backup);
        showNotif(`Restored ${backup.entries.length} sessions!`);
      } catch { showNotif("Could not read file", "error"); }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const handleClear = () => {
    onRestore({ entries: [], categories: PRESET_CATEGORIES, projects: PRESET_PROJECTS, goals: DEFAULT_GOALS });
    setConfirmClear(false);
    showNotif("All data cleared", "info");
  };

  return (
    <Card>
      <div style={{ display:"flex", alignItems:"center", gap:10, marginBottom:20 }}>
        <Database size={16} color="#f4f4f4" />
        <SectionTitle style={{ marginBottom:0 }}>DATA & BACKUP</SectionTitle>
      </div>

      <div style={{ display:"flex", gap:16, marginBottom:24 }}>
        {[
          { label:"TOTAL SESSIONS", value: entries.length },
          { label:"CATEGORIES",     value: categories.length },
          { label:"PROJECTS",       value: projects.length },
          { label:"STORAGE USED",   value: dataSize },
        ].map(({ label, value }) => (
          <div key={label} style={{ flex:1, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)", borderRadius:10, padding:"12px 14px" }}>
            <div style={{ fontSize:18, fontWeight:700, color:"#fff" }}>{value}</div>
            <div style={{ fontSize:9, fontWeight:700, letterSpacing:"0.08em", color:"#535353", marginTop:2 }}>{label}</div>
          </div>
        ))}
      </div>

      {/* Last auto-backup notice */}
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:16, padding:"10px 14px", background:"rgba(244, 244, 244,0.06)", border:"1px solid rgba(244, 244, 244,0.15)", borderRadius:8 }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ width:7, height:7, borderRadius:"50%", background: lastAutoBackup !== "Never" ? "#f4f4f4" : "#535353" }} />
          <span style={{ fontSize:11, color:"#727272" }}>Last auto-backup:</span>
          <span style={{ fontSize:11, fontWeight:700, color: lastAutoBackup !== "Never" ? "#f4f4f4" : "#d4d4d4" }}>{lastAutoBackup}</span>
        </div>
        <span style={{ fontSize:10, color:"#535353" }}>Runs automatically every day on first open</span>
      </div>

      <div style={{ display:"flex", flexWrap:"wrap", gap:10, marginBottom: confirmClear ? 20 : 0 }}>
        <ActionButton icon={Download} color="#f4f4f4" onClick={handleExportJSON}>BACKUP (JSON)</ActionButton>
        <ActionButton icon={Download} color="#d4d4d4" onClick={handleExportCSV}>EXPORT CSV</ActionButton>
        <ActionButton icon={Upload}   color="#e4e4e4" onClick={() => fileInputRef.current?.click()}>RESTORE BACKUP</ActionButton>
        <input ref={fileInputRef} type="file" accept=".json" onChange={handleImport} style={{ display:"none" }} />
        <ActionButton icon={Trash2}   color="#d4d4d4" onClick={() => setConfirmClear(true)}>CLEAR ALL DATA</ActionButton>
      </div>

      {confirmClear && (
        <div style={{ marginTop:16, padding:"16px 20px", background:"rgba(244, 244, 244,0.08)", border:"1px solid rgba(244, 244, 244,0.25)", borderRadius:10 }}>
          <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:10 }}>
            <AlertTriangle size={15} color="#d4d4d4" />
            <span style={{ fontSize:12, fontWeight:700, color:"#d4d4d4" }}>This will permanently delete all sessions and reset everything.</span>
          </div>
          <div style={{ fontSize:12, color:"#a2a2a2", marginBottom:14 }}>Export a backup first if you want to keep your data.</div>
          <div style={{ display:"flex", gap:8 }}>
            <ActionButton icon={Trash2} color="#d4d4d4" onClick={handleClear}>YES, DELETE EVERYTHING</ActionButton>
            <ActionButton icon={Check}  color="#727272" onClick={() => setConfirmClear(false)}>CANCEL</ActionButton>
          </div>
        </div>
      )}

      <div style={{ marginTop:20, display:"flex", alignItems:"flex-start", gap:8, padding:"12px 14px", background:"rgba(255,255,255,0.02)", borderRadius:8, border:"1px solid rgba(255,255,255,0.05)" }}>
        <Shield size={13} color="#727272" style={{ flexShrink:0, marginTop:1 }} />
        <span style={{ fontSize:11, color:"#535353", lineHeight:1.6 }}>
          Your data is stored locally on this computer. Use <strong style={{ color:"#727272" }}>BACKUP (JSON)</strong> regularly
          — this file restores everything exactly as it was. Store it somewhere safe like Google Drive or a USB drive.
        </span>
      </div>
    </Card>
  );
}

function GoalsSection({ goals, setGoals, showNotif }) {
  const [dailyH,  setDailyH]  = useState(Math.floor(goals.daily  / 3600));
  const [dailyM,  setDailyM]  = useState(Math.floor((goals.daily  % 3600) / 60));
  const [weeklyH, setWeeklyH] = useState(Math.floor(goals.weekly / 3600));
  const [weeklyM, setWeeklyM] = useState(Math.floor((goals.weekly % 3600) / 60));

  const save = () => {
    const daily  = dailyH  * 3600 + dailyM  * 60;
    const weekly = weeklyH * 3600 + weeklyM * 60;
    if (daily  <= 0) { showNotif("Daily goal must be > 0", "error"); return; }
    if (weekly <= 0) { showNotif("Weekly goal must be > 0", "error"); return; }
    setGoals({ daily, weekly });
    showNotif("Goals saved!");
  };

  const inputStyle = { background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:8, padding:"8px 12px", color:"#f4f4f4", fontSize:13, fontFamily:"inherit", width:"100%", outline:"none" };

  return (
    <Card>
      <SectionTitle>PRODUCTIVITY GOALS</SectionTitle>
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:24, marginTop:16 }}>
        <div>
          <div style={{ fontSize:10, color:"#535353", letterSpacing:"0.08em", marginBottom:8, fontWeight:700 }}>DAILY GOAL</div>
          <div style={{ display:"flex", gap:8 }}>
            <div style={{ flex:1, position:"relative" }}>
              <input type="number" min={0} max={23} value={dailyH} onChange={(e)=>setDailyH(+e.target.value)} style={inputStyle} />
              <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", fontSize:10, color:"#727272" }}>hrs</span>
            </div>
            <div style={{ flex:1, position:"relative" }}>
              <input type="number" min={0} max={59} value={dailyM} onChange={(e)=>setDailyM(+e.target.value)} style={inputStyle} />
              <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", fontSize:10, color:"#727272" }}>min</span>
            </div>
          </div>
        </div>
        <div>
          <div style={{ fontSize:10, color:"#535353", letterSpacing:"0.08em", marginBottom:8, fontWeight:700 }}>WEEKLY GOAL</div>
          <div style={{ display:"flex", gap:8 }}>
            <div style={{ flex:1, position:"relative" }}>
              <input type="number" min={0} max={167} value={weeklyH} onChange={(e)=>setWeeklyH(+e.target.value)} style={inputStyle} />
              <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", fontSize:10, color:"#727272" }}>hrs</span>
            </div>
            <div style={{ flex:1, position:"relative" }}>
              <input type="number" min={0} max={59} value={weeklyM} onChange={(e)=>setWeeklyM(+e.target.value)} style={inputStyle} />
              <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", fontSize:10, color:"#727272" }}>min</span>
            </div>
          </div>
        </div>
      </div>
      <SaveBtn onClick={save} />
    </Card>
  );
}

function ActivityGoalsSection({ activityGoals, categories, addActivityGoal, updateActivityGoal, deleteActivityGoal, showNotif }) {
  const BLANK = { categoryId:"", targetH:0, targetM:30, reminderTime:"21:00", days:[0,1,2,3,4,5,6], enabled:true };
  const [form, setForm] = useState(BLANK);
  const [adding, setAdding] = useState(false);

  const setF = (k, v) => setForm((f) => ({ ...f, [k]: v }));

  const toggleDay = (d) => {
    const days = form.days.includes(d) ? form.days.filter((x) => x !== d) : [...form.days, d];
    setF("days", days);
  };

  const handleAdd = () => {
    if (!form.categoryId) { showNotif("Pick a category", "error"); return; }
    const targetSeconds = form.targetH * 3600 + form.targetM * 60;
    if (targetSeconds <= 0) { showNotif("Set a target duration", "error"); return; }
    if (!form.days.length) { showNotif("Select at least one day", "error"); return; }
    addActivityGoal({ categoryId:form.categoryId, targetSeconds, reminderTime:form.reminderTime, days:form.days, enabled:true });
    setForm(BLANK);
    setAdding(false);
    showNotif("Activity goal added!");
    // Request notification permission
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  };

  const inputStyle = { background:"rgba(255,255,255,0.05)", border:"1px solid rgba(255,255,255,0.1)", borderRadius:8, padding:"8px 12px", color:"#f4f4f4", fontSize:13, fontFamily:"inherit", outline:"none" };

  return (
    <Card>
      <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", marginBottom:20 }}>
        <div style={{ display:"flex", alignItems:"center", gap:10 }}>
          <Bell size={16} color="#e4e4e4" />
          <SectionTitle style={{ marginBottom:0 }}>ACTIVITY GOALS & REMINDERS</SectionTitle>
        </div>
        <button onClick={() => setAdding((a) => !a)} style={{ display:"flex", alignItems:"center", gap:6, padding:"7px 14px", borderRadius:8, border:"1px solid rgba(244, 244, 244,0.3)", background:"rgba(244, 244, 244,0.1)", color:"#f4f4f4", cursor:"pointer", fontSize:11, fontFamily:"inherit", fontWeight:700 }}>
          <Plus size={12} /> NEW GOAL
        </button>
      </div>

      {/* Existing goals */}
      <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
        {activityGoals.length === 0 && !adding && (
          <p style={{ fontSize:12, color:"#535353", textAlign:"center", padding:"20px 0" }}>
            No activity goals yet. Add one to get daily reminders and progress tracking.
          </p>
        )}
        {activityGoals.map((goal) => {
          const cat = categories.find((c) => c.id === goal.categoryId);
          const fmtTs = (iso) => {
            if (!iso) return null;
            const d = new Date(iso);
            return `${d.toLocaleDateString()} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
          };
          const tsLabel = goal.updatedAt && goal.updatedAt !== goal.createdAt
            ? `updated ${fmtTs(goal.updatedAt)}`
            : goal.createdAt ? `added ${fmtTs(goal.createdAt)}` : null;
          return (
            <div key={goal.id} style={{ display:"flex", alignItems:"center", gap:12, padding:"12px 16px", borderRadius:10, background:"rgba(255,255,255,0.03)", border:"1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ width:8, height:8, borderRadius:"50%", background:cat?.color||"#737373", flexShrink:0 }} />
              <div style={{ flex:1 }}>
                <div style={{ fontSize:13, fontWeight:700, color:"#f4f4f4", marginBottom:3 }}>{cat?.name || "Unknown"}</div>
                <div style={{ fontSize:11, color:"#727272", display:"flex", gap:10, flexWrap:"wrap" }}>
                  <span>Target: {fmtDuration(goal.targetSeconds)}</span>
                  {goal.reminderTime && <span>{goal.reminderTime}</span>}
                  <span>{(goal.days||[0,1,2,3,4,5,6]).map((d)=>DAYS_FULL[d]).join(", ")}</span>
                </div>
                {tsLabel && (
                  <div style={{ fontSize:10, color:"#404040", marginTop:4, fontWeight:700 }}>{tsLabel}</div>
                )}
              </div>
              <button
                onClick={() => updateActivityGoal(goal.id, { enabled: !goal.enabled })}
                title={goal.enabled ? "Disable" : "Enable"}
                style={{ background:"transparent", border:"none", cursor:"pointer", padding:4, display:"flex", alignItems:"center" }}
              >
                {goal.enabled ? <Bell size={14} color="#e4e4e4" /> : <BellOff size={14} color="#535353" />}
              </button>
              <button
                onClick={() => { deleteActivityGoal(goal.id); showNotif("Goal removed", "info"); }}
                style={{ background:"transparent", border:"none", cursor:"pointer", color:"#535353", padding:4, borderRadius:4, display:"flex", alignItems:"center", transition:"color 0.15s" }}
                onMouseEnter={(e) => e.currentTarget.style.color="#d4d4d4"}
                onMouseLeave={(e) => e.currentTarget.style.color="#535353"}
              >
                <Trash2 size={13} />
              </button>
            </div>
          );
        })}
      </div>

      {/* Add form */}
      {adding && (
        <div style={{ marginTop:20, padding:"20px", background:"rgba(255,255,255,0.03)", borderRadius:12, border:"1px solid rgba(255,255,255,0.08)", display:"flex", flexDirection:"column", gap:16 }}>
          <div style={{ fontSize:11, fontWeight:700, letterSpacing:"0.08em", color:"#727272" }}>NEW ACTIVITY GOAL</div>

          {/* Category */}
          <div>
            <div style={{ fontSize:10, color:"#535353", letterSpacing:"0.08em", marginBottom:6, fontWeight:700 }}>ACTIVITY</div>
            <select value={form.categoryId} onChange={(e)=>setF("categoryId",e.target.value)} style={{ ...inputStyle, width:"100%" }}>
              <option value="">Select activity…</option>
              {categories.map((c)=><option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>

          {/* Target duration */}
          <div>
            <div style={{ fontSize:10, color:"#535353", letterSpacing:"0.08em", marginBottom:6, fontWeight:700 }}>DAILY TARGET</div>
            <div style={{ display:"flex", gap:8 }}>
              <div style={{ flex:1, position:"relative" }}>
                <input type="number" min={0} max={23} value={form.targetH} onChange={(e)=>setF("targetH",+e.target.value)} style={{ ...inputStyle, width:"100%" }} />
                <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", fontSize:10, color:"#727272" }}>hrs</span>
              </div>
              <div style={{ flex:1, position:"relative" }}>
                <input type="number" min={0} max={59} value={form.targetM} onChange={(e)=>setF("targetM",+e.target.value)} style={{ ...inputStyle, width:"100%" }} />
                <span style={{ position:"absolute", right:10, top:"50%", transform:"translateY(-50%)", fontSize:10, color:"#727272" }}>min</span>
              </div>
            </div>
          </div>

          {/* Reminder time */}
          <div>
            <div style={{ fontSize:10, color:"#535353", letterSpacing:"0.08em", marginBottom:6, fontWeight:700 }}>REMINDER TIME (if goal not done by this time)</div>
            <input type="time" value={form.reminderTime} onChange={(e)=>setF("reminderTime",e.target.value)} style={{ ...inputStyle, width:160 }} />
          </div>

          {/* Active days */}
          <div>
            <div style={{ fontSize:10, color:"#535353", letterSpacing:"0.08em", marginBottom:8, fontWeight:700 }}>ACTIVE DAYS</div>
            <div style={{ display:"flex", gap:6 }}>
              {DAYS_FULL.map((d, i) => (
                <button
                  key={i}
                  onClick={() => toggleDay(i)}
                  style={{
                    width:36, height:36, borderRadius:8, border:"none", cursor:"pointer", fontFamily:"inherit",
                    fontSize:11, fontWeight:700,
                    background: form.days.includes(i) ? "rgba(244, 244, 244,0.2)" : "rgba(255,255,255,0.05)",
                    color:      form.days.includes(i) ? "#f4f4f4" : "#535353",
                    transition: "all 0.15s",
                  }}
                >
                  {d.slice(0,2)}
                </button>
              ))}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display:"flex", gap:8 }}>
            <button onClick={handleAdd} style={{ flex:1, padding:"10px", borderRadius:8, border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:700, fontSize:12, background:"#f4f4f4", color:"#000", display:"flex", alignItems:"center", justifyContent:"center", gap:6 }}>
              <Check size={14} /> SAVE GOAL
            </button>
            <button onClick={() => { setAdding(false); setForm(BLANK); }} style={{ padding:"10px 16px", borderRadius:8, border:"1px solid rgba(255,255,255,0.08)", cursor:"pointer", background:"transparent", color:"#727272", fontFamily:"inherit", fontSize:12 }}>
              Cancel
            </button>
          </div>
        </div>
      )}

      <div style={{ marginTop:16, padding:"10px 14px", background:"rgba(244, 244, 244,0.06)", border:"1px solid rgba(244, 244, 244,0.15)", borderRadius:8 }}>
        <span style={{ fontSize:11, color:"#a2a2a2", lineHeight:1.6 }}>
          <strong style={{ color:"#e4e4e4" }}>Browser notifications</strong> will fire at the reminder time if a goal isn't done yet. Make sure to allow notifications when prompted.
        </span>
      </div>
    </Card>
  );
}

function ActionButton({ icon: Icon, color, onClick, children }) {
  return (
    <button onClick={onClick} style={{ display:"flex", alignItems:"center", gap:7, padding:"9px 16px", borderRadius:8, border:`1px solid ${color}35`, background:`${color}12`, color, cursor:"pointer", fontSize:11, fontFamily:"inherit", fontWeight:700, letterSpacing:"0.06em", transition:"all 0.15s", whiteSpace:"nowrap" }}>
      <Icon size={13} /> {children}
    </button>
  );
}

function SectionTitle({ children, style={} }) {
  return <div style={{ fontSize:11, fontWeight:700, letterSpacing:"0.08em", color:"var(--text-muted)", ...style }}>{children}</div>;
}

function Field({ label, children, style={} }) {
  return (
    <div style={style}>
      <div style={{ fontSize:10, color:"var(--text-muted)", letterSpacing:"0.08em", marginBottom:6, fontWeight:700 }}>{label}</div>
      {children}
    </div>
  );
}

function SaveBtn({ onClick }) {
  return (
    <button onClick={onClick} style={{ marginTop:16, display:"flex", alignItems:"center", gap:6, padding:"8px 18px", borderRadius:8, border:"1px solid rgba(244, 244, 244,0.3)", background:"rgba(244, 244, 244,0.1)", color:"#f4f4f4", cursor:"pointer", fontSize:12, fontFamily:"inherit", fontWeight:700, letterSpacing:"0.05em" }}>
      <Check size={13} /> SAVE
    </button>
  );
}

function addBtnStyle(color) {
  return { display:"flex", alignItems:"center", gap:6, padding:"8px 16px", borderRadius:8, border:`1px solid ${color}40`, background:`${color}15`, color, cursor:"pointer", fontSize:12, fontFamily:"inherit", fontWeight:700, letterSpacing:"0.05em", whiteSpace:"nowrap" };
}