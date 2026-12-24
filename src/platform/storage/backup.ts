import { unassignedCurl } from "../../exercises/library/legacyCurl";
import { locale, locales, theme, themes } from "../../preferences";
import { validProfile, type Profile } from "../../profile/profile";
import { validJournal, type Journal } from "../../training/log";

export type Backup = {
  format: "kchlk";
  version: 1;
  createdAt: number;
  revision: number;
  profileRevision: number;
  journal: Journal;
  profile: Profile;
  theme: typeof theme.value;
  locale: typeof locale.value;
};
export class InvalidBackup extends Error {}
export class BackupConflict extends Error {}

function validLinks({ programs, sessions, draft }: Journal) {
  const history = new Map(sessions.map((s) => [s.id, s]));
  const versions = new Map(programs?.versions.map((v) => [v.revisionId, v]));
  for (const o of programs?.occurrences ?? []) {
    const session = o.sessionId ? history.get(o.sessionId) : undefined;
    if (o.status === "completed" || o.status === "partial") {
      const v = versions.get(o.revisionId);
      const link = session?.program;
      if (
        !v ||
        !link ||
        link.occurrenceId !== o.id ||
        link.dayId !== o.dayId ||
        link.revisionId !== o.revisionId ||
        link.version !== v.version ||
        link.name !== v.name ||
        !Number.isSafeInteger(link.dayNumber) ||
        v.days[link.dayNumber - 1]?.dayId !== o.dayId ||
        link.partial !== (o.status === "partial")
      )
        return false;
      history.delete(o.sessionId);
    } else if (session) return false;
    else if (o.status !== "running") continue;
    // Removing planned sets is allowed. Only completed attempts require a saved result.
    const entries = session?.entries ?? draft;
    const sets = new Map(
      entries.flatMap((e) =>
        e.sets.map(
          (s) =>
            [s.setId, { entryId: e.entryId, id: e.id, side: s.side }] as const,
        ),
      ),
    );
    for (const a of o.attempts ?? []) {
      const match = sets.get(a.setId);
      const choosingArm =
        !session &&
        unassignedCurl(a) &&
        versions
          .get(o.revisionId)
          ?.days.find((d) => d.dayId === o.dayId)
          ?.slots.some(
            (s) => s.slotId === a.slotId && s.sideBasis === undefined,
          );
      if (session && !!match !== (a.outcome === "completed")) return false;
      if (
        match &&
        (match.entryId !== a.entryId ||
          match.id !== a.exerciseId ||
          (match.side !== a.side && !choosingArm))
      )
        return false;
    }
  }
  return [...history.values()].every((s) => s.program === undefined);
}
function checkedJournal(journal: unknown) {
  if (
    !validJournal(journal) ||
    journal.sessions.some(
      (s) =>
        !s.id || !s.entries.length || s.entries.some((e) => !e.sets.length),
    ) ||
    !validLinks(journal)
  )
    throw new InvalidBackup();
  return journal;
}
export function validateBackup(data: Backup) {
  if (
    !data ||
    data.format !== "kchlk" ||
    data.version !== 1 ||
    !Number.isSafeInteger(data.createdAt) ||
    !Number.isFinite(new Date(data.createdAt).valueOf()) ||
    ![data.revision, data.profileRevision].every(
      (n) => Number.isSafeInteger(n) && n >= 0,
    ) ||
    !themes.includes(data.theme) ||
    !locales.includes(data.locale) ||
    !validProfile(data.profile) ||
    data.profile.weights.some((w) => !Number.isFinite(new Date(w.at).valueOf()))
  )
    throw new InvalidBackup();
  checkedJournal(data.journal);
  return data;
}
export function parseBackup(raw: string): Backup {
  try {
    return validateBackup(JSON.parse(raw));
  } catch {
    throw new InvalidBackup();
  }
}

export type ImportFile =
  { kind: "full"; backup: Backup } | { kind: "journal"; journal: Journal };

export function parseImport(raw: string): ImportFile {
  try {
    const value = JSON.parse(raw);
    if (!value || typeof value !== "object" || Array.isArray(value))
      throw new InvalidBackup();
    // A broken or newer backup must never fall through to journal-only import.
    if (
      "format" in value ||
      "version" in value ||
      "journal" in value ||
      "profile" in value
    )
      return { kind: "full", backup: validateBackup(value) };
    return { kind: "journal", journal: checkedJournal(value) };
  } catch {
    throw new InvalidBackup();
  }
}

export function restored(copy: Pick<Backup, "theme" | "locale">) {
  // Preferences use the existing best-effort localStorage watchers, outside IndexedDB.
  theme.value = copy.theme;
  locale.value = copy.locale;
  for (const name of ["kchlk.journal", "kchlk.profile"]) {
    try {
      const channel = new BroadcastChannel(name);
      channel.postMessage("restored");
      channel.close();
    } catch {
      /* Other tabs also refresh on focus. */
    }
  }
}
