import { useState } from "react";

const DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
const TYPES = ["Strength","Cardio","Flexibility","HIIT","Rest"];

const TYPE_COLORS = {
  Strength: { bg: "#E6F1FB", color: "#0C447C" },
  Cardio:   { bg: "#EAF3DE", color: "#3B6D11" },
  Flexibility: { bg: "#FAEEDA", color: "#854F0B" },
  HIIT:     { bg: "#FAECE7", color: "#993C1D" },
  Rest:     { bg: "#F1EFE8", color: "#5F5E5A" },
};

function runSmartRules(exercises) {
  const alerts = [];
  const dayCounts = {};
  const dayTypes = {};

  exercises.forEach((e) => {
    dayCounts[e.day] = (dayCounts[e.day] || 0) + 1;
    if (!dayTypes[e.day]) dayTypes[e.day] = [];
    dayTypes[e.day].push(e.type);
  });

  // Rule 1: No rest day when 6+ active days planned
  const activeDays = Object.keys(dayCounts).filter((d) => dayCounts[d] > 0);
  const hasRest = exercises.some((e) => e.type === "Rest");
  if (activeDays.length >= 6 && !hasRest) {
    alerts.push({ kind: "warn", msg: "You have 6+ active days with no Rest day. Add a rest day to prevent overtraining." });
  }

  // Rule 2: More than 5 exercises on a single day
  Object.entries(dayCounts).forEach(([day, count]) => {
    if (count > 5) {
      alerts.push({ kind: "warn", msg: `${day} has ${count} exercises — consider splitting it into two sessions.` });
    }
  });

  // Rule 3: 3+ consecutive HIIT days
  let streak = 0;
  let hiitFlagged = false;
  DAYS.forEach((d) => {
    if ((dayTypes[d] || []).includes("HIIT")) {
      streak++;
      if (streak >= 3 && !hiitFlagged) {
        alerts.push({ kind: "warn", msg: "3+ consecutive HIIT days detected. High-intensity sessions need recovery days in between." });
        hiitFlagged = true;
      }
    } else {
      streak = 0;
    }
  });

  // Rule 4: Well-balanced week tip
  const types = exercises.map((e) => e.type);
  if (
    types.includes("Strength") &&
    types.includes("Cardio") &&
    types.includes("Flexibility") &&
    hasRest
  ) {
    alerts.push({ kind: "info", msg: "Great balance! Your plan includes strength, cardio, flexibility, and rest — a well-rounded week." });
  }

  return alerts;
}

export default function App() {
  const [exercises, setExercises] = useState([]);
  const [name, setName]   = useState("");
  const [day, setDay]     = useState("");
  const [type, setType]   = useState("");
  const [sets, setSets]   = useState("");
  const [reps, setReps]   = useState("");
  const [notes, setNotes] = useState("");
  const [formError, setFormError] = useState("");

  const canAdd = name.trim() !== "" && day !== "" && type !== "";

  function handleAdd() {
    if (!canAdd) return;
    const setsNum = parseInt(sets);
    if (sets && (isNaN(setsNum) || setsNum < 1 || setsNum > 20)) {
      setFormError("Sets must be a number between 1 and 20.");
      return;
    }
    setFormError("");
    setExercises([
      ...exercises,
      {
        id: Date.now(),
        name: name.trim(),
        day,
        type,
        sets: sets ? setsNum : null,
        reps: reps.trim() || null,
        notes: notes.trim() || null,
      },
    ]);
    setName(""); setDay(""); setType(""); setSets(""); setReps(""); setNotes("");
  }

  function handleRemove(id) {
    setExercises(exercises.filter((e) => e.id !== id));
  }

  function handleReset() {
    if (exercises.length === 0) return;
    if (window.confirm("Reset your entire plan? This cannot be undone.")) {
      setExercises([]);
    }
  }

  function handleSave() {
    if (exercises.length === 0) { alert("Nothing to save yet!"); return; }
    const blob = new Blob(
      [JSON.stringify({ version: 1, savedAt: new Date().toISOString(), exercises }, null, 2)],
      { type: "application/json" }
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "workout-plan.json";
    a.click();
  }

  function handleLoad(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const data = JSON.parse(evt.target.result);
        if (!data.exercises || !Array.isArray(data.exercises)) throw new Error();
        setExercises(data.exercises);
      } catch {
        alert("Could not load file — make sure it is a valid workout plan JSON.");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  }

  const alerts = runSmartRules(exercises);
  const activeDays = new Set(exercises.map((e) => e.day)).size;
  const strengthCount = exercises.filter((e) => e.type === "Strength").length;
  const cardioCount   = exercises.filter((e) => e.type === "Cardio").length;

  const grouped = {};
  DAYS.forEach((d) => { grouped[d] = exercises.filter((e) => e.day === d); });

  return (
    <div style={styles.appShell}>
      {/* ── LEFT PANEL ── */}
      <div style={styles.leftPanel}>
        <div style={styles.panelHeader}>
          <span style={{ fontSize: 20 }}>🏋️</span>
          <h1 style={styles.appTitle}>Workout Planner</h1>
        </div>

        {/* How to use guide */}
        <div style={styles.guideBox}>
          <p style={styles.guideTitle}>How to use this app</p>
          <ol style={styles.guideList}>
            <li>Fill in the exercise form and click <strong>Add exercise</strong></li>
            <li>The smart rules engine flags overtraining or imbalance</li>
            <li>Click <strong>Save</strong> to download your plan as a JSON file, or <strong>Load</strong> to restore one</li>
          </ol>
        </div>

        <p style={styles.sectionLabel}>Add exercise</p>

        {/* Form */}
        <div style={styles.formGroup}>
          <label style={styles.label}>Exercise name *</label>
          <input
            style={styles.input}
            placeholder="e.g. Bench press"
            value={name}
            maxLength={60}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div style={styles.formRow}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Day *</label>
            <select style={styles.input} value={day} onChange={(e) => setDay(e.target.value)}>
              <option value="">Select day</option>
              {DAYS.map((d) => <option key={d}>{d}</option>)}
            </select>
          </div>
          <div style={styles.formGroup}>
            <label style={styles.label}>Type *</label>
            <select style={styles.input} value={type} onChange={(e) => setType(e.target.value)}>
              <option value="">Select type</option>
              {TYPES.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>

        <div style={styles.formRow}>
          <div style={styles.formGroup}>
            <label style={styles.label}>Sets</label>
            <input style={styles.input} type="number" min="1" max="20" placeholder="e.g. 3" value={sets} onChange={(e) => setSets(e.target.value)} />
          </div>
          <div style={styles.formGroup}>
            <label style={styles.label}>Reps / Duration</label>
            <input style={styles.input} placeholder="e.g. 10 or 30 min" maxLength={20} value={reps} onChange={(e) => setReps(e.target.value)} />
          </div>
        </div>

        <div style={styles.formGroup}>
          <label style={styles.label}>Notes (optional)</label>
          <textarea style={{ ...styles.input, minHeight: 60, resize: "vertical" }} placeholder="e.g. Focus on form" value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>

        {formError && <p style={styles.errorText}>{formError}</p>}

        <button style={{ ...styles.btn, ...styles.btnPrimary, opacity: canAdd ? 1 : 0.45 }} disabled={!canAdd} onClick={handleAdd}>
          + Add exercise
        </button>

        {/* Save / Load / Reset */}
        <div style={{ ...styles.btnRow, marginTop: "auto", paddingTop: 12, borderTop: "1px solid #e5e7eb" }}>
          <button style={styles.btn} onClick={handleSave}>⬇ Save</button>
          <label style={{ ...styles.btn, cursor: "pointer" }}>
            ⬆ Load
            <input type="file" accept=".json" style={{ display: "none" }} onChange={handleLoad} />
          </label>
          <button style={{ ...styles.btn, color: "#b91c1c" }} onClick={handleReset}>↺ Reset</button>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div style={styles.rightPanel}>
        <div style={styles.outputHeader}>
          <h2 style={styles.outputTitle}>Your weekly plan</h2>
          <span style={styles.countLabel}>{exercises.length} exercise{exercises.length !== 1 ? "s" : ""}</span>
        </div>

        {/* Stats */}
        <div style={styles.statsRow}>
          {[
            { label: "Active days", val: activeDays },
            { label: "Strength sessions", val: strengthCount },
            { label: "Cardio sessions", val: cardioCount },
          ].map(({ label, val }) => (
            <div key={label} style={styles.statCard}>
              <div style={styles.statVal}>{val}</div>
              <div style={styles.statLbl}>{label}</div>
            </div>
          ))}
        </div>

        {/* Smart rule alerts */}
        {alerts.map((a, i) => (
          <div key={i} style={{ ...styles.alert, ...(a.kind === "warn" ? styles.alertWarn : styles.alertInfo) }}>
            {a.kind === "warn" ? "⚠ " : "✓ "}{a.msg}
          </div>
        ))}

        {/* Exercise list */}
        {exercises.length === 0 ? (
          <div style={styles.emptyState}>
            <p style={{ fontSize: 32, opacity: 0.25 }}>📋</p>
            <p>No exercises yet — add one to get started.</p>
          </div>
        ) : (
          DAYS.filter((d) => grouped[d].length > 0).map((d) => (
            <div key={d}>
              <p style={styles.dayLabel}>📅 {d}</p>
              {grouped[d].map((ex) => (
                <div key={ex.id} style={styles.exerciseCard}>
                  <div style={{ flex: 1 }}>
                    <p style={styles.exName}>{ex.name}</p>
                    <div style={styles.metaRow}>
                      <span style={{ ...styles.badge, background: TYPE_COLORS[ex.type]?.bg, color: TYPE_COLORS[ex.type]?.color }}>
                        {ex.type}
                      </span>
                      {ex.sets && <span style={styles.metaText}>{ex.sets} sets{ex.reps ? ` × ${ex.reps}` : ""}</span>}
                      {!ex.sets && ex.reps && <span style={styles.metaText}>{ex.reps}</span>}
                    </div>
                    {ex.notes && <p style={styles.notesText}>{ex.notes}</p>}
                  </div>
                  <button style={styles.removeBtn} onClick={() => handleRemove(ex.id)}>🗑</button>
                </div>
              ))}
            </div>
          ))
        )}
      </div>
    </div>
  );
}

const styles = {
  appShell: { display: "flex", minHeight: "100vh", fontFamily: "system-ui, sans-serif", background: "#f9fafb" },
  leftPanel: { width: 320, minWidth: 280, background: "#f3f4f6", borderRight: "1px solid #e5e7eb", padding: "1.25rem", display: "flex", flexDirection: "column", gap: 12 },
  rightPanel: { flex: 1, padding: "1.25rem", display: "flex", flexDirection: "column", gap: 12, overflowY: "auto" },
  panelHeader: { display: "flex", alignItems: "center", gap: 8, paddingBottom: 12, borderBottom: "1px solid #e5e7eb" },
  appTitle: { fontSize: 16, fontWeight: 600, margin: 0, color: "#111827" },
  guideBox: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: "0.75rem 1rem" },
  guideTitle: { fontSize: 12, fontWeight: 600, color: "#374151", marginBottom: 6 },
  guideList: { paddingLeft: 16, fontSize: 12, color: "#6b7280", lineHeight: 1.7 },
  sectionLabel: { fontSize: 11, fontWeight: 600, color: "#9ca3af", textTransform: "uppercase", letterSpacing: "0.06em", margin: 0 },
  formGroup: { display: "flex", flexDirection: "column", gap: 4 },
  formRow: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 },
  label: { fontSize: 12, color: "#6b7280" },
  input: { width: "100%", fontSize: 13, padding: "6px 10px", border: "1px solid #d1d5db", borderRadius: 6, background: "#fff", color: "#111827", fontFamily: "inherit", boxSizing: "border-box" },
  errorText: { fontSize: 12, color: "#b91c1c", margin: 0 },
  btn: { fontSize: 13, padding: "7px 14px", borderRadius: 6, cursor: "pointer", border: "1px solid #d1d5db", background: "#fff", color: "#374151", display: "inline-flex", alignItems: "center", gap: 5 },
  btnPrimary: { background: "#111827", color: "#fff", border: "none", width: "100%", justifyContent: "center" },
  btnRow: { display: "flex", gap: 8, flexWrap: "wrap" },
  outputHeader: { display: "flex", alignItems: "center", justifyContent: "space-between" },
  outputTitle: { fontSize: 15, fontWeight: 600, margin: 0, color: "#111827" },
  countLabel: { fontSize: 12, color: "#9ca3af" },
  statsRow: { display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 8 },
  statCard: { background: "#f3f4f6", borderRadius: 8, padding: "0.75rem", textAlign: "center" },
  statVal: { fontSize: 22, fontWeight: 600, color: "#111827" },
  statLbl: { fontSize: 11, color: "#9ca3af", marginTop: 2 },
  alert: { fontSize: 12, padding: "8px 12px", borderRadius: 8, border: "1px solid" },
  alertWarn: { background: "#fffbeb", color: "#92400e", borderColor: "#fde68a" },
  alertInfo: { background: "#ecfdf5", color: "#065f46", borderColor: "#a7f3d0" },
  emptyState: { textAlign: "center", color: "#9ca3af", fontSize: 13, padding: "3rem 0", flex: 1 },
  dayLabel: { fontSize: 12, fontWeight: 600, color: "#6b7280", marginBottom: 6, display: "flex", alignItems: "center", gap: 5 },
  exerciseCard: { background: "#fff", border: "1px solid #e5e7eb", borderRadius: 8, padding: "0.75rem 1rem", display: "flex", alignItems: "flex-start", gap: 8, marginBottom: 8 },
  exName: { fontSize: 14, fontWeight: 600, margin: 0, color: "#111827" },
  metaRow: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", marginTop: 4 },
  badge: { fontSize: 11, padding: "2px 8px", borderRadius: 100, fontWeight: 500 },
  metaText: { fontSize: 12, color: "#6b7280" },
  notesText: { fontSize: 12, color: "#9ca3af", fontStyle: "italic", margin: "4px 0 0" },
  removeBtn: { background: "none", border: "none", cursor: "pointer", fontSize: 16, padding: 4, color: "#9ca3af" },
};
