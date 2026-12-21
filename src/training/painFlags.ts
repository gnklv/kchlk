import type { Entry, Session } from "./log";
import { isWorkSet } from "./results";

export type PainFlag = "pain" | "priorPain";

// A product safeguard, independent of station, gym, program slot and weekly frequency.
export function painFlags(
  sessions: readonly Session[],
  draft: readonly Entry[] = [],
  only?: string,
) {
  const flags = new Map<string, PainFlag>();
  const answered = new Map<string, number>();
  const latest = new Map<string, number>();
  const ordered = [...sessions].sort((a, b) => b.finishedAt - a.finishedAt);
  for (const [index, session] of ordered.entries()) {
    const work = new Map<string, boolean>();
    for (const { id, sets } of session.entries) {
      if ((only && only !== id) || flags.has(id)) continue;
      if (sets.some((s) => s.pain)) {
        const time = session.finishedAt;
        if (index < 4 || (answered.get(id) ?? -Infinity) <= time)
          flags.set(id, (latest.get(id) ?? time) > time ? "priorPain" : "pain");
        continue;
      }
      for (const set of sets) {
        if (!isWorkSet(set)) continue;
        if (!latest.has(id)) latest.set(id, session.finishedAt);
        work.set(id, work.get(id) !== false && set.pain === false);
      }
    }
    if (!session.program?.partial)
      for (const [id, clear] of work)
        if (clear && !answered.has(id)) answered.set(id, session.finishedAt);
  }
  for (const { id, sets } of draft)
    if ((!only || only === id) && sets.some((s) => s.pain))
      flags.set(id, "pain");
  return flags;
}
