import { test, expect } from "@playwright/test";
import { goalWritingSeconds } from "../../src/shared/goal-time";

test("objectif de temps : sessions comptees depuis le jour de creation", () => {
  const sessions = [
    { startedAt: "2026-12-09T23:00:00", durationSeconds: 1000 },
    { startedAt: "2026-12-10T09:00:00", durationSeconds: 600 },
    { startedAt: "2026-12-12T09:00:00", durationSeconds: 1800 }
  ];
  expect(goalWritingSeconds("2026-12-10T15:00:00", sessions)).toBe(2400);
  expect(goalWritingSeconds("2026-12-10T15:00:00", undefined)).toBe(0);
});
