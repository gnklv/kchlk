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

export const noteLimit = 500;
export function validNote(value: unknown) {
  return (
    value === undefined ||
    (typeof value === "string" && value.length <= noteLimit)
  );
}
export type FeedbackCommand =
  | { kind: "readiness"; value?: number }
  | { kind: "draftNote"; value?: string }
  | Extract<JournalWrite, { kind: "exertion" | "note" }>;

export function prepareFeedback(
  journal: Journal,
  command: FeedbackCommand,
): { next: Journal; write: JournalWrite } | undefined {
  if (command.kind === "draftNote" || command.kind === "readiness") {
    const { draft, live } = journal;
    if (!draft.length) return;
    if (
      command.kind === "readiness" &&
      (!validRating(command.value, 5) || !beforeFirstSet(draft))
    )
      return;
    if (command.kind === "draftNote" && !validNote(command.value)) return;
    const readiness =
      command.kind === "readiness" ? command.value : journal.readiness;
    const note = command.kind === "draftNote" ? command.value : journal.note;
    return {
      next: { ...journal, readiness, note },
      write: { kind: "draft", draft, live, readiness, note },
    };
  }
  if (
    command.kind === "note"
      ? !validNote(command.value)
      : !validRating(command.value, 10)
  )
    return;
  const index = journal.sessions.findIndex((s) => s.id === command.id);
  if (index < 0) return;
  const sessions = [...journal.sessions];
  sessions[index] = { ...sessions[index]!, [command.kind]: command.value };
  return { next: { ...journal, sessions }, write: command };
}
