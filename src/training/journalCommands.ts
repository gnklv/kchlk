import { repeatDraft, type RepeatRequest } from "./repeatSession";
import { begin, reconcile } from "./live";
import {
  previewTrainingProgram,
  type PreviewInput,
} from "../programs/previewTrainingProgram";
import { applyProgram, type ProgramCommand } from "../programs/domain/program";
import { finish, type Journal } from "./log";
import type { JournalWrite } from "./journalRepository";

export type JournalCommand =
  ProgramCommand | RepeatRequest | { kind: "complete" };
type Prepared = {
  next: Journal;
  write: Extract<JournalWrite, { kind: "draft" }>;
};

// Build the next state and its single atomic write without publishing either.
export function prepareJournalCommand(
  journal: Journal,
  command: JournalCommand,
  createId: () => string,
  now: number,
  previewInput?: PreviewInput,
): Prepared | undefined {
  if (command.kind === "complete") {
    const next = { ...journal, sessions: [...journal.sessions] };
    if (!finish(next, now)) return;
    const completed = next.sessions[0]!;
    completed.id ??= createId();
    return {
      next,
      write: {
        kind: "draft",
        draft: next.draft,
        live: next.live,
        completed,
        ...(completed.program ? { programs: next.programs } : {}),
      },
    };
  }
  if (command.kind === "repeatSession") {
    const draft = repeatDraft(journal, command.entryIds, createId);
    if (!draft) return;
    const live = command.start ? begin(draft[0]!.entryId, now) : undefined;
    return {
      next: { ...journal, draft, live },
      write: { kind: "draft", draft, live },
    };
  }
  if (command.kind === "accept") {
    if (!previewInput) return;
    const fresh = previewTrainingProgram(previewInput);
    if (
      fresh.kind !== "ready" ||
      JSON.stringify(fresh.week) !== JSON.stringify(command.week)
    )
      return;
    command = { ...command, week: fresh.week };
  }
  const next = applyProgram(journal, command, createId, now);
  if (!next) return;
  next.live =
    command.kind === "start"
      ? begin(next.draft[0]!.entryId, now)
      : reconcile(journal, next.draft, now);
  if (command.kind === "replace" && next.live) {
    const replacement = next.draft.find(
      (e) => !journal.draft.some((old) => old.entryId === e.entryId),
    );
    if (replacement) next.live.entryId = replacement.entryId;
  }
  return {
    next,
    write: {
      kind: "draft",
      draft: next.draft,
      live: next.live,
      programs: next.programs,
      readiness: next.readiness,
      note: next.note,
    },
  };
}
