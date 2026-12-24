// Objectifs de temps : secondes ecrites depuis le jour de creation de l objectif.

export function goalWritingSeconds(
  createdAt: string,
  sessions: ReadonlyArray<{ startedAt: string; durationSeconds: number }> | undefined
): number {
  const created = new Date(createdAt);
  created.setHours(0, 0, 0, 0);
  const from = Number.isNaN(created.getTime()) ? 0 : created.getTime();
  let total = 0;
  for (const session of sessions || []) {
    if (new Date(session.startedAt).getTime() >= from) total += Math.max(0, session.durationSeconds || 0);
  }
  return total;
}

// Secondes ecrites pendant le jour, la semaine (du lundi) ou le mois en cours.
export function goalPeriodSeconds(
  period: "day" | "week" | "month",
  sessions: ReadonlyArray<{ startedAt: string; durationSeconds: number }> | undefined,
  now: Date = new Date()
): number {
  const from = new Date(now);
  from.setHours(0, 0, 0, 0);
  if (period === "week") from.setDate(from.getDate() - ((from.getDay() + 6) % 7));
  if (period === "month") from.setDate(1);
  let total = 0;
  for (const session of sessions || []) {
    const at = new Date(session.startedAt).getTime();
    if (at >= from.getTime() && at <= now.getTime()) total += Math.max(0, session.durationSeconds || 0);
  }
  return total;
}
