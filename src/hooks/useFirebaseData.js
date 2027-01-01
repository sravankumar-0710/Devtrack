import { useState, useEffect, useCallback } from "react";
import { ref, onValue, set, update, remove } from "firebase/database";
import { db } from "../firebase";
import { PRESET_CATEGORIES, PRESET_PROJECTS, DEFAULT_GOALS } from "../data/constants";

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * useFirebaseData — syncs core app data to/from Firebase Realtime Database
 * using per-item keyed writes so concurrent edits never overwrite whole collections.
 */
export function useFirebaseData(uid, onError) {
  const [entries,       setEntries]       = useState([]);
  const [categories,    setCategories]    = useState(PRESET_CATEGORIES);
  const [projects,      setProjects]      = useState(PRESET_PROJECTS);
  const [goals,         setGoals]         = useState(DEFAULT_GOALS);
  const [activityGoals, setActivityGoals] = useState([]);
  const [synced,        setSynced]        = useState(false);

  const reportError = useCallback((label, err) => {
    console.error(`Firebase error (${label}):`, err);
    onError?.(`Failed to save (${label}). Check your connection.`);
  }, [onError]);

  useEffect(() => {
    if (!uid) return;

    const userRef = ref(db, `users/${uid}`);
    const unsub = onValue(
      userRef,
      (snapshot) => {
        const data = snapshot.val();
        if (data) {
          setEntries(data.entries ? Object.values(data.entries) : []);
          setCategories(data.categories ? Object.values(data.categories) : PRESET_CATEGORIES);
          setProjects(data.projects ? Object.values(data.projects) : PRESET_PROJECTS);
          setGoals(data.goals || DEFAULT_GOALS);
          setActivityGoals(data.activityGoals ? Object.values(data.activityGoals) : []);
        } else {
          set(ref(db, `users/${uid}`), {
            entries:       {},
            categories:    arrayToObject(PRESET_CATEGORIES),
            projects:      arrayToObject(PRESET_PROJECTS),
            goals:         DEFAULT_GOALS,
            activityGoals: {},
          }).catch((err) => reportError("init", err));
        }
        setSynced(true);
      },
      (err) => {
        reportError("sync", err);
        setSynced(true);
      }
    );

    return unsub;
  }, [uid, reportError]);

  // ── Keyed per-item mutations ────────────────────────────────────────────────
  const addEntry = (entry) => {
    const id = makeId();
    const newEntry = { ...entry, id, createdAt: new Date().toISOString() };
    setEntries((prev) => [...prev, newEntry]);
    if (uid) {
      set(ref(db, `users/${uid}/entries/${id}`), newEntry).catch((err) => reportError("add entry", err));
    }
  };

  const deleteEntry = (id) => {
    setEntries((prev) => prev.filter((e) => e.id !== id));
    if (uid) {
      remove(ref(db, `users/${uid}/entries/${id}`)).catch((err) => reportError("delete entry", err));
    }
  };

  const addCategory = (c) => {
    const id = makeId();
    const item = { ...c, id };
    setCategories((prev) => [...prev, item]);
    if (uid) {
      set(ref(db, `users/${uid}/categories/${id}`), item).catch((err) => reportError("add category", err));
    }
  };

  const deleteCategory = (id) => {
    setCategories((prev) => prev.filter((c) => c.id !== id));
    if (uid) {
      remove(ref(db, `users/${uid}/categories/${id}`)).catch((err) => reportError("delete category", err));
    }
  };

  const addProject = (p) => {
    const id = makeId();
    const item = { ...p, id };
    setProjects((prev) => [...prev, item]);
    if (uid) {
      set(ref(db, `users/${uid}/projects/${id}`), item).catch((err) => reportError("add project", err));
    }
  };

  const deleteProject = (id) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    if (uid) {
      remove(ref(db, `users/${uid}/projects/${id}`)).catch((err) => reportError("delete project", err));
    }
  };

  const addActivityGoal = (goal) => {
    const id = makeId();
    const now = new Date().toISOString();
    const item = { ...goal, id, createdAt: now, updatedAt: now };
    setActivityGoals((prev) => [...prev, item]);
    if (uid) {
      set(ref(db, `users/${uid}/activityGoals/${id}`), item).catch((err) => reportError("add activity goal", err));
    }
  };

  const updateActivityGoal = (id, patch) => {
    const nextPatch = { ...patch, updatedAt: new Date().toISOString() };
    setActivityGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...nextPatch } : g)));
    if (uid) {
      update(ref(db, `users/${uid}/activityGoals/${id}`), nextPatch).catch((err) => reportError("update activity goal", err));
    }
  };

  const deleteActivityGoal = (id) => {
    setActivityGoals((prev) => prev.filter((g) => g.id !== id));
    if (uid) {
      remove(ref(db, `users/${uid}/activityGoals/${id}`)).catch((err) => reportError("delete activity goal", err));
    }
  };

  const updateGoals = (newGoals) => {
    setGoals(newGoals);
    if (uid) {
      set(ref(db, `users/${uid}/goals`), newGoals).catch((err) => reportError("update goals", err));
    }
  };

  const onRestore = (backup) => {
    const e  = backup.entries       || [];
    const c  = backup.categories    || PRESET_CATEGORIES;
    const p  = backup.projects      || PRESET_PROJECTS;
    const g  = backup.goals         || DEFAULT_GOALS;
    const ag = backup.activityGoals || [];
    setEntries(e); setCategories(c); setProjects(p); setGoals(g); setActivityGoals(ag);
    if (uid) {
      update(ref(db, `users/${uid}`), {
        entries:       arrayToObject(e),
        categories:    arrayToObject(c),
        projects:      arrayToObject(p),
        goals:         g,
        activityGoals: arrayToObject(ag),
      }).catch((err) => reportError("restore backup", err));
    }
  };

  return {
    entries, categories, projects, goals, activityGoals, synced,
    addEntry, deleteEntry,
    addCategory, deleteCategory,
    addProject, deleteProject,
    updateGoals,
    addActivityGoal, updateActivityGoal, deleteActivityGoal,
    onRestore,
  };
}

function arrayToObject(arr) {
  if (!arr || arr.length === 0) return {};
  return arr.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});
}
