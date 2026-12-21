import type { JournalWrite } from "./journalRepository";
import type { Entry, Journal } from "./log";

export function validRating(value: unknown, max: 5 | 10) {
  return (
    value === undefined ||
    (typeof value === "number" &&
      Number.isInteger(value) &&
      value >= 1 &&
      value <= max)
  );
}
export function beforeFirstSet(draft: readonly Entry[]) {
  return (
    draft.length > 0 &&
    !draft.some((entry) => entry.sets.some((set) => set.done))
  );
}

export type RatingCommand =
  | { kind: "readiness"; value?: number }
  | Extract<JournalWrite, { kind: "exertion" }>;
export function prepareRating(
  journal: Journal,
  command: RatingCommand,
): { next: Journal; write: JournalWrite } | undefined {
  const { value } = command;
  if (command.kind === "readiness") {
    if (!validRating(value, 5) || !beforeFirstSet(journal.draft)) return;
    return {
      next: { ...journal, readiness: value },
      write: {
        kind: "draft",
        draft: journal.draft,
        live: journal.live,
        readiness: value,
      },
    };
  }
  if (!validRating(value, 10)) return;
  const index = journal.sessions.findIndex((s) => s.id === command.id);
  if (index < 0) return;
  const sessions = [...journal.sessions];
  sessions[index] = { ...sessions[index]!, exertion: value };
  return { next: { ...journal, sessions }, write: command };
}
