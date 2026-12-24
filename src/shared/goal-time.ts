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
