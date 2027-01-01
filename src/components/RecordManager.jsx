import { useState } from "react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Add01Icon, Delete02Icon } from "@hugeicons/core-free-icons";
import { Card, ProgressBar, EmptyState } from "./UI";
import AnimatedList from "./AnimatedList";

const STATUS_COLORS = {
  "Not Started": "#535353",
  "In Progress": "#e4e4e4",
  "Completed":   "#f4f4f4",
  "To Start":    "#535353",
  "Done":        "#f4f4f4",
};

const inputStyle = {
  background:   "rgba(255,255,255,0.04)",
  border:       "1px solid rgba(255,255,255,0.1)",
  borderRadius: 6,
  padding:      "8px 10px",
  fontSize:     12,
  color:        "#f4f4f4",
  fontFamily:   "inherit",
  outline:      "none",
};

/**
 * RecordManager — generic add/list/delete UI for a Project Consistency
 * "database" (Goals, Certifications, Habits, Notes, Resources, Roadmap, Placement).
 *
 * Props:
 *   title    {string}
 *   fields   {Array<{key,label,type,options?}>}  first field = record's title
 *   items    {Array}
 *   onAdd    {fn(item)}
 *   onDelete {fn(id)}
 *   onUpdate {fn(id, patch)}   optional — enables inline progress/streak editing
 *   accent   {string}
 */
export function RecordManager({ title, fields, items, onAdd, onDelete, onUpdate, accent = "#f4f4f4" }) {
  const [form, setForm] = useState(() => emptyForm(fields));
  const titleKey = fields[0].key;

  const handleAdd = () => {
    if (!form[titleKey]?.toString().trim()) return;
    onAdd(form);
    setForm(emptyForm(fields));
  };

  return (
    <Card>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <h3 style={{ fontSize: 13, fontWeight: 700, color: "#fff", letterSpacing: "0.04em", margin: 0 }}>{title}</h3>
        <span style={{ fontSize: 11, color: "#727272" }}>{items.length} item{items.length === 1 ? "" : "s"}</span>
      </div>

      {/* Add form */}
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 18 }}>
        {fields.map((f) => (
          <Field key={f.key} f={f} value={form[f.key]} onChange={(v) => setForm({ ...form, [f.key]: v })} />
        ))}
        <button
          onClick={handleAdd}
          style={{
            background: accent, color: "#000", border: "none", borderRadius: 6,
            padding: "8px 14px", fontSize: 12, fontWeight: 700, cursor: "pointer",
            display: "flex", alignItems: "center", gap: 4,
          }}
        >
          <HugeiconsIcon icon={Add01Icon} size={14} strokeWidth={2.2} /> Add
        </button>
      </div>

      {/* List */}
      {items.length === 0 ? (
        <EmptyState message="Nothing here yet." />
      ) : (
        <AnimatedList
          items={items}
          width="100%"
          maxHeight={480}
          gap={10}
          radius={12}
          animation="pop"
          stagger={0.03}
          animateOnce
          frame={false}
          theme="dark"
          renderItem={(item) => (
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, width: "100%", minWidth: 0 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "5px 14px", flex: 1, minWidth: 0 }}>
                <span style={{ fontSize: 13.5, fontWeight: 700, color: "#f4f4f4", width: "100%" }}>
                  {item[titleKey]}
                </span>

                {fields.slice(1).map((f) => {
                  const val = item[f.key];
                  if (val === undefined || val === "" || val === null) return null;

                  if (f.type === "progress") {
                    return (
                      <div key={f.key} style={{ width: "100%", marginTop: 2 }} onClick={(ev) => ev.stopPropagation()}>
                        <ProgressBar pct={Number(val) || 0} color={accent} />
                        <div style={{ fontSize: 11, color: "rgba(244, 244, 244,0.5)", marginTop: 4, display: "flex", alignItems: "center", gap: 8 }}>
                          {val}% complete
                          {onUpdate && (
                            <input
                              type="range" min={0} max={100} value={val}
                              onChange={(e) => onUpdate(item.id, { [f.key]: Number(e.target.value) })}
                              style={{ width: 90 }}
                            />
                          )}
                        </div>
                      </div>
                    );
                  }

                  if (f.key === "status") {
                    return (
                      <span
                        key={f.key}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onUpdate && onUpdate(item.id, { status: nextStatus(val, f.options) });
                        }}
                        title={onUpdate ? "Click to advance status" : undefined}
                        style={{
                          fontSize: 10.5, fontWeight: 700, padding: "2px 8px", borderRadius: 10,
                          background: `${STATUS_COLORS[val] || "#535353"}22`,
                          color: STATUS_COLORS[val] || "#d4d4d4",
                          cursor: onUpdate ? "pointer" : "default",
                        }}
                      >
                        {val}
                      </span>
                    );
                  }

                  if (f.key === "link" && val) {
                    return (
                      <a
                        key={f.key}
                        href={val}
                        target="_blank"
                        rel="noreferrer"
                        onClick={(ev) => ev.stopPropagation()}
                        style={{ fontSize: 11.5, color: "#d4d4d4" }}
                      >
                        {val}
                      </a>
                    );
                  }

                  return (
                    <span key={f.key} style={{ fontSize: 11.5, color: "rgba(244, 244, 244,0.55)" }}>
                      {f.label}: {val}
                    </span>
                  );
                })}
              </div>

              <button
                onClick={(ev) => { ev.stopPropagation(); onDelete(item.id); }}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "rgba(244, 244, 244,0.45)", padding: 4, flexShrink: 0 }}
              >
                <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={1.8} />
              </button>
            </div>
          )}
        />
      )}
    </Card>
  );
}

function Field({ f, value, onChange }) {
  if (f.type === "select") {
    return (
      <select value={value || ""} onChange={(e) => onChange(e.target.value)} style={{ ...inputStyle, flex: "1 1 130px" }}>
        <option value="">{f.label}</option>
        {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    );
  }
  if (f.type === "textarea") {
    return (
      <textarea
        placeholder={f.label}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        rows={1}
        style={{ ...inputStyle, flex: "1 1 100%", resize: "vertical" }}
      />
    );
  }
  if (f.type === "progress") {
    return (
      <input
        type="number" min={0} max={100} placeholder="%"
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
        style={{ ...inputStyle, flex: "0 1 70px" }}
      />
    );
  }
  return (
    <input
      type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
      placeholder={f.label}
      value={value || ""}
      onChange={(e) => onChange(e.target.value)}
      style={{ ...inputStyle, flex: "1 1 120px" }}
    />
  );
}

function nextStatus(current, options) {
  if (!options) return current;
  const i = options.indexOf(current);
  return options[(i + 1) % options.length];
}

function emptyForm(fields) {
  return fields.reduce((acc, f) => ({ ...acc, [f.key]: "" }), {});
}
