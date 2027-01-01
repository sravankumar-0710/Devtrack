import { useState, useEffect, useCallback } from "react";
import { ref, onValue, set, update, remove } from "firebase/database";
import { db } from "../firebase";
import { CAREER_LEVELS, INITIAL_LEARNING, CERT_ROADMAP_PRESET } from "../data/consistencyConstants";

const LOCAL_KEY = "devtrack_local_consistency";

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

const COLLECTIONS = [
  "certifications",
  "notes",
  "resources",
  "roadmapItems",
  "placementItems",
  "devProjects",
  "linkCards",
];

function emptyState() {
  return COLLECTIONS.reduce((acc, c) => ({ ...acc, [c]: [] }), {});
}

function defaultSeeds() {
  const seededRoadmap = INITIAL_LEARNING.map((name, i) => ({
    id: `seed-${i}`,
    item: name,
    stage: CAREER_LEVELS[Math.min(i, CAREER_LEVELS.length - 1)],
    status: i === 0 ? "In Progress" : "Not Started",
    progress: 0,
  }));
  const seededCerts = CERT_ROADMAP_PRESET.map((name, i) => ({
    id: `cert-seed-${i}`,
    certificate: name,
    provider: "",
    status: "Not Started",
    startDate: "",
    endDate: "",
    credential: "",
  }));
  return { seededRoadmap, seededCerts };
}

function readLocal() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocal(data) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(data));
  } catch (err) {
    console.error("LocalStorage error:", err);
  }
}

/**
 * useConsistencyData — syncs Consistency collections to Firebase RTDB
 * (per-item keyed writes), or directly to localStorage when uid === "local".
 */
export function useConsistencyData(uid, onError) {
  const [state, setState] = useState(emptyState);
  const [mission, setMission] = useState({
    statement: "Become an AI / Software Engineer in ~1 year.",
    quote: "Consistency beats intensity.",
  });
  const [synced, setSynced] = useState(false);

  const isLocal = uid === "local";

  const reportError = useCallback((label, err) => {
    console.error(`Firebase error (${label}):`, err);
    onError?.(`Failed to save (${label}). Check your connection.`);
  }, [onError]);

  useEffect(() => {
    if (!uid) return;

    if (uid === "local") {
      const val = readLocal();
      if (val) {
        const next = emptyState();
        COLLECTIONS.forEach((c) => {
          next[c] = Array.isArray(val[c]) ? val[c] : [];
        });
        setState(next);
        if (val.mission) setMission(val.mission);
      } else {
        const { seededRoadmap, seededCerts } = defaultSeeds();
        const seeded = { ...emptyState(), roadmapItems: seededRoadmap, certifications: seededCerts };
        setState(seeded);
        writeLocal({ ...seeded, mission });
      }
      setSynced(true);
      return;
    }

    const r = ref(db, `users/${uid}/consistency`);
    const unsub = onValue(
      r,
      (snap) => {
        const val = snap.val();
        if (val) {
          const next = {};
          COLLECTIONS.forEach((c) => {
            next[c] = val[c] ? Object.values(val[c]) : [];
          });
          setState(next);
          if (val.mission) setMission(val.mission);
        } else {
          const { seededRoadmap, seededCerts } = defaultSeeds();
          set(ref(db, `users/${uid}/consistency`), {
            roadmapItems: arrayToObject(seededRoadmap),
            certifications: arrayToObject(seededCerts),
            mission,
          }).catch((err) => reportError("consistency init", err));
        }
        setSynced(true);
      },
      (err) => {
        reportError("consistency sync", err);
        setSynced(true);
      }
    );

    return unsub;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid]);

  const addItem = (col, item) => {
    const id = makeId();
    const now = new Date().toISOString();
    const newItem = { ...item, id, createdAt: now };
    setState((s) => {
      const next = { ...s, [col]: [...(s[col] || []), newItem] };
      if (isLocal) writeLocal({ ...next, mission });
      return next;
    });
    if (uid && !isLocal) {
      set(ref(db, `users/${uid}/consistency/${col}/${id}`), newItem)
        .catch((err) => reportError(`add ${col}`, err));
    }
  };

  const updateItem = (col, id, patch) => {
    const nextPatch = { ...patch, updatedAt: new Date().toISOString() };
    setState((s) => {
      const next = {
        ...s,
        [col]: (s[col] || []).map((it) => (it.id === id ? { ...it, ...nextPatch } : it)),
      };
      if (isLocal) writeLocal({ ...next, mission });
      return next;
    });
    if (uid && !isLocal) {
      update(ref(db, `users/${uid}/consistency/${col}/${id}`), nextPatch)
        .catch((err) => reportError(`update ${col}`, err));
    }
  };

  const deleteItem = (col, id) => {
    setState((s) => {
      const next = { ...s, [col]: (s[col] || []).filter((it) => it.id !== id) };
      if (isLocal) writeLocal({ ...next, mission });
      return next;
    });
    if (uid && !isLocal) {
      remove(ref(db, `users/${uid}/consistency/${col}/${id}`))
        .catch((err) => reportError(`delete ${col}`, err));
    }
  };

  const saveMission = (m) => {
    setMission(m);
    if (isLocal) writeLocal({ ...state, mission: m });
    if (uid && !isLocal) {
      set(ref(db, `users/${uid}/consistency/mission`), m)
        .catch((err) => reportError("save mission", err));
    }
  };

  return {
    ...state,
    mission,
    synced,
    addItem,
    updateItem,
    deleteItem,
    saveMission,
  };
}

function arrayToObject(arr) {
  if (!arr || arr.length === 0) return {};
  return arr.reduce((acc, item) => {
    acc[item.id] = item;
    return acc;
  }, {});
}
