import { test, expect } from "@playwright/test";
import { goalPeriodSeconds } from "../../src/shared/goal-time";

test("objectif par jour, semaine et mois", () => {
  // Le 24/12/2026 est un jeudi ; la semaine commence le lundi 21.
  const now = new Date("2026-12-24T18:00:00");
  const sessions = [
    { startedAt: "2026-11-30T10:00:00", durationSeconds: 1 },
    { startedAt: "2026-12-01T10:00:00", durationSeconds: 10 },
    { startedAt: "2026-12-20T23:00:00", durationSeconds: 100 },
    { startedAt: "2026-12-21T08:00:00", durationSeconds: 1000 },
    { startedAt: "2026-12-24T09:00:00", durationSeconds: 10000 }
  ];
  expect(goalPeriodSeconds("day", sessions, now)).toBe(10000);
  expect(goalPeriodSeconds("week", sessions, now)).toBe(11000);
  expect(goalPeriodSeconds("month", sessions, now)).toBe(11110);
});
