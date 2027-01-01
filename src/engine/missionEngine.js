import { PLAN_365, DSA_YEAR_TARGET } from "../data/curriculum365";

/**
 * TRACKS — canonical readiness tracks derived directly from the 365-day curriculum.
 * Single source of truth used by missionEngine.js and ReadinessPanel.jsx.
 */
export const TRACKS = {
  fullstack: "Full Stack (Vol 1–4)",
  dsa:       "DSA",
  coreCS:    "Core CS (Vol 6)",
  aiml:      "AI / ML (Vol 5)",
  placement: "Placement (Vol 7)",
};

const TRACK_VOLUMES = {
  fullstack: [1, 2, 3, 4],
  aiml:      [5],
  coreCS:    [6],
  placement: [7],
};

/**
 * missionEngine.js — pure state & readiness functions backed by curriculum365.js.
 */
export function emptyEngineState() {
  return {
    dsaSolved: {},
    githubCommits: {},
    completedDays: {},
    completedTracks: {},
    trackDsaLog: {},
  };
}

function dateKey(date) {
  return date.toISOString().slice(0, 10);
}

/** Spaced repetition: pull completed 365-day plan days finished ~1, ~7, and ~30 days ago. */
export function getRevisionDays(engineState = {}, date = new Date()) {
  const completedDays = engineState.completedDays || {};
  const targets = [1, 7, 30].map((offset) => {
    const d = new Date(date);
    d.setDate(d.getDate() - offset);
    return { offset, key: dateKey(d) };
  });

  const picks = [];
  const seen = new Set();

  targets.forEach(({ offset, key }) => {
    const match = Object.entries(completedDays).find(
      ([dayNum, iso]) => typeof iso === "string" && iso.slice(0, 10) === key && !seen.has(Number(dayNum))
    );
    if (match) {
      const dayNum = Number(match[0]);
      const plan = PLAN_365[dayNum - 1];
      if (plan) {
        seen.add(dayNum);
        picks.push({ ...plan, daysAgo: offset });
      }
    }
  });

  return picks;
}

/** Suggest the next incomplete day after today (or earliest missed day) as a bonus round. */
export function getBonusDay(engineState = {}, todayNum = 1) {
  const completedDays = engineState.completedDays || {};
  const upcoming = PLAN_365.find((d) => d.day > todayNum && !completedDays[d.day]);
  if (upcoming) return upcoming;
  return PLAN_365.find((d) => !completedDays[d.day]) || null;
}

export function logDSA(engineState = {}, count, date = new Date()) {
  const key = dateKey(date);
  const dsaSolved = { ...(engineState.dsaSolved || {}) };
  dsaSolved[key] = Math.max(0, (dsaSolved[key] || 0) + count);
  return { ...engineState, dsaSolved };
}

export function logGithubCommits(engineState = {}, count, date = new Date()) {
  const key = dateKey(date);
  const githubCommits = { ...(engineState.githubCommits || {}) };
  githubCommits[key] = Math.max(0, (githubCommits[key] || 0) + count);
  return { ...engineState, githubCommits };
}

/** Compute per-track readiness directly from completedDays (PLAN_365) and dsaSolved. */
export function computeReadiness(engineState = {}) {
  const completedDays = engineState.completedDays || {};
  const dsaSolved = Object.values(engineState.dsaSolved || {}).reduce((a, b) => a + b, 0);
  const githubCommits = Object.values(engineState.githubCommits || {}).reduce((a, b) => a + b, 0);

  const byTrack = {};
  Object.entries(TRACK_VOLUMES).forEach(([track, volumes]) => {
    const days = PLAN_365.filter((d) => volumes.includes(d.volume));
    const done = days.filter((d) => !!completedDays[d.day]).length;
    byTrack[track] = days.length ? Math.round((done / days.length) * 100) : 0;
  });

  byTrack.dsa = DSA_YEAR_TARGET ? Math.min(100, Math.round((dsaSolved / DSA_YEAR_TARGET) * 100)) : 0;

  const trackValues = Object.values(byTrack);
  const overall = trackValues.length
    ? Math.round(trackValues.reduce((a, b) => a + b, 0) / trackValues.length)
    : 0;

  return { overall, byTrack, dsaSolved, githubCommits };
}

/** Overall 365-day curriculum completion summary. */
export function curriculumProgressSummary(engineState = {}) {
  const completedDays = engineState.completedDays || {};
  const total = PLAN_365.length;
  const done = PLAN_365.filter((d) => !!completedDays[d.day]).length;
  const pct = total ? Math.round((done / total) * 100) : 0;
  return { done, total, pct };
}
