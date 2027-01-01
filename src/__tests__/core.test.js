import { describe, it, expect } from "vitest";
import { fmt, fmtDuration, fmtH, calcStreak, buildCategoryData } from "../utils/helpers";
import { dateForDay, todayDayNum } from "../data/curriculum365";
import {
  emptyEngineState,
  logDSA,
  logGithubCommits,
  computeReadiness,
  curriculumProgressSummary,
  getRevisionDays,
  getBonusDay,
} from "../engine/missionEngine";

describe("helpers", () => {
  it("formats seconds cleanly", () => {
    expect(fmt(0)).toBe("00:00:00");
    expect(fmt(3661)).toBe("01:01:01");
    expect(fmtDuration(300)).toBe("5m");
    expect(fmtDuration(3900)).toBe("1h 5m");
    expect(fmtH(5400)).toBe("1.5h");
  });

  it("calculates consecutive streak ending today", () => {
    const now = new Date();
    const d0 = now.toISOString().slice(0, 10);
    const y = new Date(now); y.setDate(y.getDate() - 1);
    const d1 = y.toISOString().slice(0, 10);
    expect(calcStreak([])).toBe(0);
    expect(calcStreak([{ date: d0, duration: 60 }, { date: d1, duration: 60 }])).toBe(2);
  });

  it("builds category totals with colors", () => {
    const cats = [{ id: "c1", name: "Coding", color: "#6EE7B7" }];
    const entries = [{ categoryId: "c1", duration: 3600 }, { categoryId: "c1", duration: 1800 }];
    const data = buildCategoryData(entries, cats);
    expect(data).toHaveLength(1);
    expect(data[0].name).toBe("Coding");
    expect(data[0].seconds).toBe(5400);
  });
});

describe("missionEngine (unified curriculum365)", () => {
  it("initializes empty state cleanly", () => {
    const s = emptyEngineState();
    expect(s.completedDays).toEqual({});
    expect(s.dsaSolved).toEqual({});
    expect(s.githubCommits).toEqual({});
  });

  it("logs DSA problems and GitHub commits without mutating input", () => {
    const d = new Date("2027-01-01T10:00:00Z");
    const base = emptyEngineState();
    const s1 = logDSA(base, 3, d);
    const s2 = logGithubCommits(s1, 5, d);
    expect(base.dsaSolved).toEqual({});
    expect(s2.dsaSolved["2027-01-01"]).toBe(3);
    expect(s2.githubCommits["2027-01-01"]).toBe(5);
  });

  it("computes readiness and progress summary from completedDays", () => {
    const state = {
      ...emptyEngineState(),
      completedDays: { 1: "2027-01-01T10:00:00Z", 2: "2027-01-01T11:00:00Z" },
      dsaSolved: { "2027-01-01": 42 },
      githubCommits: { "2027-01-01": 7 },
    };
    const progress = curriculumProgressSummary(state);
    expect(progress.total).toBe(365);
    expect(progress.done).toBe(2);

    const readiness = computeReadiness(state);
    expect(readiness.dsaSolved).toBe(42);
    expect(readiness.githubCommits).toBe(7);
    expect(readiness.byTrack.dsa).toBeGreaterThan(0);
    expect(readiness.byTrack.fullstack).toBeGreaterThan(0);
  });

  it("picks spaced-repetition revision days and next bonus day", () => {
    const now = new Date("2027-01-10T10:00:00Z");
    const d1 = new Date("2027-01-09T10:00:00Z").toISOString();
    const d7 = new Date("2027-01-03T10:00:00Z").toISOString();
    const state = {
      ...emptyEngineState(),
      completedDays: { 1: d7, 2: d1 },
    };
    const rev = getRevisionDays(state, now);
    expect(rev.map((r) => r.day)).toEqual([2, 1]);

    const bonus = getBonusDay(state, 5);
    expect(bonus.day).toBe(6);
  });

  it("isolates Day 1 per user via planStartDate", () => {
    const today = new Date();
    const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
    const tenDaysAgo = new Date(today);
    tenDaysAgo.setDate(tenDaysAgo.getDate() - 9);
    const tenDaysAgoStr = `${tenDaysAgo.getFullYear()}-${String(tenDaysAgo.getMonth() + 1).padStart(2, "0")}-${String(tenDaysAgo.getDate()).padStart(2, "0")}`;

    expect(todayDayNum(todayStr)).toBe(1);
    expect(todayDayNum(tenDaysAgoStr)).toBe(10);
    expect(dateForDay(1, todayStr).getDate()).toBe(today.getDate());
  });
});
