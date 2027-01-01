import { useState, useEffect, useCallback } from "react";
import { ref, onValue, set } from "firebase/database";
import { db } from "../firebase";
import { getPlanForDay, dateForDay, todayDayNum } from "../data/curriculum365";
import {
  emptyEngineState,
  getRevisionDays,
  getBonusDay,
  logDSA,
  logGithubCommits,
  computeReadiness,
  curriculumProgressSummary,
} from "../engine/missionEngine";

const ALL_TRACK_KEYS = ["t1", "t2", "t3", "t4"];
const LOCAL_KEY = "devtrack_local_engine";

function readLocalEngine() {
  try {
    const raw = localStorage.getItem(LOCAL_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeLocalEngine(next) {
  try {
    localStorage.setItem(LOCAL_KEY, JSON.stringify(next));
  } catch (err) {
    console.error("LocalStorage error:", err);
  }
}

function dsaDateKey(dayNum) {
  return dateForDay(dayNum).toISOString().slice(0, 10);
}

/**
 * useMissionEngine — single curriculum engine backed by curriculum365.js,
 * synced in real time to users/{uid}/missionEngine in Firebase.
 */
export function useMissionEngine(uid, onError) {
  const [engineState, setEngineState] = useState(emptyEngineState());
  const [synced, setSynced] = useState(false);

  const isLocal = uid === "local";

  useEffect(() => {
    if (!uid) return;
    if (uid === "local") {
      const val = readLocalEngine();
      setEngineState(val ? { ...emptyEngineState(), ...val } : emptyEngineState());
      setSynced(true);
      return;
    }
    const r = ref(db, `users/${uid}/missionEngine`);
    const unsub = onValue(
      r,
      (snap) => {
        const val = snap.val();
        setEngineState(val ? { ...emptyEngineState(), ...val } : emptyEngineState());
        setSynced(true);
      },
      (err) => {
        console.error("Firebase error (missionEngine sync):", err);
        onError?.("Failed to sync curriculum progress.");
        setSynced(true);
      }
    );
    return unsub;
  }, [uid, onError]);

  const persist = useCallback((next) => {
    setEngineState(next);
    if (isLocal) {
      writeLocalEngine(next);
      return;
    }
    if (uid) {
      set(ref(db, `users/${uid}/missionEngine`), next).catch((err) => {
        console.error("Firebase error (missionEngine write):", err);
        onError?.("Failed to save progress. Check your connection.");
      });
    }
  }, [uid, isLocal, onError]);

  // Keep completedTracks, completedDays, and DSA log in sync
  const syncDayFromTracks = (state, dayNum) => {
    const dayTracks = (state.completedTracks || {})[dayNum] || {};
    const allDone = ALL_TRACK_KEYS.every((k) => dayTracks[k]);
    const completedDays = { ...(state.completedDays || {}) };
    if (allDone) {
      if (!completedDays[dayNum]) completedDays[dayNum] = new Date().toISOString();
    } else {
      delete completedDays[dayNum];
    }
    return { ...state, completedDays };
  };

  const syncDsaForTrack = (state, dayNum, turningOn) => {
    const plan = getPlanForDay(dayNum);
    const target = plan?.dsaTarget || 0;
    if (!target) return state;
    const key = dsaDateKey(dayNum);
    const trackDsaLog = { ...(state.trackDsaLog || {}) };
    const dsaSolved = { ...(state.dsaSolved || {}) };
    const prevContribution = trackDsaLog[dayNum] || 0;
    if (turningOn && !prevContribution) {
      dsaSolved[key] = (dsaSolved[key] || 0) + target;
      trackDsaLog[dayNum] = target;
    } else if (!turningOn && prevContribution) {
      dsaSolved[key] = Math.max(0, (dsaSolved[key] || 0) - prevContribution);
      delete trackDsaLog[dayNum];
    }
    return { ...state, dsaSolved, trackDsaLog };
  };

  const markDayComplete = (dayNum) => {
    if (!dayNum) return;
    const completedTracks = { ...(engineState.completedTracks || {}) };
    completedTracks[dayNum] = { t1: true, t2: true, t3: true, t4: true };
    let next = { ...engineState, completedTracks };
    next = syncDsaForTrack(next, dayNum, true);
    next = syncDayFromTracks(next, dayNum);
    persist(next);
  };

  const markDayIncomplete = (dayNum) => {
    if (!dayNum) return;
    const completedTracks = { ...(engineState.completedTracks || {}) };
    delete completedTracks[dayNum];
    let next = { ...engineState, completedTracks };
    next = syncDsaForTrack(next, dayNum, false);
    next = syncDayFromTracks(next, dayNum);
    persist(next);
  };

  const toggleDayComplete = (dayNum) => {
    if (!dayNum) return;
    isDayComplete(dayNum) ? markDayIncomplete(dayNum) : markDayComplete(dayNum);
  };

  const isDayComplete = (dayNum) => !!(engineState.completedDays || {})[dayNum];

  const toggleTrackComplete = (dayNum, trackKey) => {
    if (!dayNum || !trackKey) return;
    const completedTracks = { ...(engineState.completedTracks || {}) };
    const dayTracks = { ...(completedTracks[dayNum] || {}) };
    const turningOn = !dayTracks[trackKey];
    dayTracks[trackKey] = turningOn;
    completedTracks[dayNum] = dayTracks;

    let next = { ...engineState, completedTracks };
    if (trackKey === "t3") next = syncDsaForTrack(next, dayNum, turningOn);
    next = syncDayFromTracks(next, dayNum);
    persist(next);
  };

  const isTrackComplete = (dayNum, trackKey) =>
    !!(engineState.completedTracks || {})[dayNum]?.[trackKey];

  const addDSA           = (count) => persist(logDSA(engineState, count));
  const addGithubCommits = (count) => persist(logGithubCommits(engineState, count));

  const todayNum     = todayDayNum();
  const revisionDays = getRevisionDays(engineState, new Date());
  const bonusDay     = getBonusDay(engineState, todayNum);
  const readiness    = computeReadiness(engineState);
  const progress     = curriculumProgressSummary(engineState);

  return {
    synced,
    engineState,
    revisionDays,
    bonusDay,
    readiness,
    progress,
    markDayComplete,
    markDayIncomplete,
    toggleDayComplete,
    isDayComplete,
    toggleTrackComplete,
    isTrackComplete,
    addDSA,
    addGithubCommits,
  };
}
