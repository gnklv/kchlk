import type { JournalWrite, Snapshot } from "./journalRepository";
import { validLive, type LiveWorkout } from "./live";

export interface PauseCheckpoint {
  save(value: string): void;
  load(): string | null;
  clear(): void;
}

// Only clock data belongs in tab storage. The draft always comes from IndexedDB.
function clock(live?: LiveWorkout) {
  return (
    live && {
      startedAt: live.startedAt,
      entryId: live.entryId,
      pausedMs: live.pausedMs,
      pausedAt: live.pausedAt,
    }
  );
}

export function checkpoint(
  revision: number,
  committed: LiveWorkout | undefined,
  pending: JournalWrite[],
  live: LiveWorkout,
) {
  // The page can disappear between any two queued transactions.
  const bases = [clock(committed)];
  for (const write of pending) {
    if (write.kind === "draft") bases.push(clock(write.live));
    else if (write.kind === "note" || write.kind === "exertion")
      bases.push(bases.at(-1));
  }
  return JSON.stringify({ revision, bases, target: clock(live) });
}

export function recoverPause(
  raw: string | null,
  { journal, revision }: Snapshot,
) {
  const { live, draft } = journal;
  if (!raw || !live) return;
  try {
    const saved = JSON.parse(raw);
    const base = saved.bases?.[revision - saved.revision];
    const target = saved.target;
    if (
      !Number.isSafeInteger(saved.revision) ||
      !base ||
      base.startedAt !== live.startedAt ||
      base.entryId !== live.entryId ||
      base.pausedMs !== live.pausedMs ||
      base.pausedAt !== live.pausedAt ||
      target?.startedAt !== live.startedAt ||
      target.entryId !== live.entryId ||
      (target.pausedMs === live.pausedMs &&
        target.pausedAt === live.pausedAt) ||
      target.pausedMs < live.pausedMs
    )
      return;
    const next = {
      ...live,
      pausedMs: target.pausedMs,
      pausedAt: target.pausedAt,
    };
    if (live.rest)
      next.rest = {
        ...live.rest,
        endsAt: live.rest.endsAt + (next.pausedMs - live.pausedMs),
      };
    if (validLive(next, draft)) return next;
  } catch {
    // Ignore corrupt tab storage without blocking access to the journal.
  }
}
