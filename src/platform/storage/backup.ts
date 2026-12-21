import { unassignedCurl } from "../../exercises/library/legacyCurl";
import { locale, locales, theme, themes } from "../../preferences";
import {
  validProfile,
  emptyProfile,
  type Profile,
  type Snapshot,
} from "../../profile/profile";
import { validJournal, type Journal, type Session } from "../../training/log";
import { stores, result, transaction } from "./database";
import { openWorkspace } from "./workspace";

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
function check(data: Backup) {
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
    data.profile.weights.some(
      (w) => !Number.isFinite(new Date(w.at).valueOf()),
    ) ||
    !validJournal(data.journal) ||
    data.journal.sessions.some(
      (s) =>
        !s.id || !s.entries.length || s.entries.some((e) => !e.sets.length),
    ) ||
    !validLinks(data.journal)
  )
    throw new InvalidBackup();
  return data;
}
export function parseBackup(raw: string): Backup {
  try {
    return check(JSON.parse(raw));
  } catch {
    throw new InvalidBackup();
  }
}

const allStores = [...stores, "profiles"] as const;
async function snapshot(
  tx: IDBTransaction,
  workspace: string,
): Promise<Backup> {
  const [preferences, active, rows, programs, profile]: [
    Pick<Journal, "favorites" | "layout">,
    {
      draft: Journal["draft"];
      revision: number;
      readiness?: number;
      note?: string;
      live?: Journal["live"];
    },
    (Session & { workspace: string })[],
    Journal["programs"],
    Snapshot | undefined,
  ] = await Promise.all([
    result(tx.objectStore("meta").get(workspace)),
    result(tx.objectStore("drafts").get(workspace)),
    result(tx.objectStore("sessions").index("byWorkspace").getAll(workspace)),
    result(tx.objectStore("programs").get(workspace)),
    result(tx.objectStore("profiles").get(workspace)),
  ]);
  return check({
    format: "kchlk",
    version: 1,
    createdAt: Date.now(),
    revision: active.revision,
    profileRevision: profile?.revision ?? 0,
    journal: {
      ...preferences,
      draft: active.draft,
      note: active.note,
      ...(active.readiness !== undefined
        ? { readiness: active.readiness }
        : {}),
      ...(active.live ? { live: active.live } : {}),
      sessions: rows.reverse().map(({ workspace: _, ...session }) => session),
      ...(programs === undefined ? {} : { programs }),
    },
    profile: profile?.profile ?? emptyProfile(),
    theme: theme.value,
    locale: locale.value,
  });
}
export async function readBackup() {
  const storage = openWorkspace();
  try {
    const { db, workspace } = await storage.open();
    return await transaction(db, allStores, "readonly", (tx) =>
      snapshot(tx, workspace),
    );
  } finally {
    storage.close();
  }
}

export async function restoreBackup(incoming: Backup, expectedCurrent: Backup) {
  // Freeze both arguments before opening storage, including values from Vue refs.
  const copy = parseBackup(JSON.stringify(incoming));
  const expected = JSON.stringify({ ...expectedCurrent, createdAt: 0 });
  const storage = openWorkspace();
  try {
    const { db, workspace } = await storage.open();
    await transaction(db, allStores, "readwrite", async (tx) => {
      const current = await snapshot(tx, workspace);
      // Favorites and layout are independent of the draft revision.
      if (JSON.stringify({ ...current, createdAt: 0 }) !== expected)
        throw new BackupConflict();
      const revision = current.revision + 1,
        profileRevision = current.profileRevision + 1;
      if (
        !Number.isSafeInteger(revision) ||
        !Number.isSafeInteger(profileRevision)
      )
        throw new BackupConflict();
      const { favorites, layout, draft, programs, sessions } = copy.journal;
      const history = tx.objectStore("sessions");
      const keys = await result(
        history.index("byWorkspace").getAllKeys(workspace),
      );
      for (const key of keys) history.delete(key);
      for (const session of [...sessions].reverse())
        history.add({ ...session, workspace });
      tx.objectStore("meta").put({ favorites, layout }, workspace);
      tx.objectStore("drafts").put(
        {
          draft,
          revision,
          readiness: copy.journal.readiness,
          note: copy.journal.note,
          live: copy.journal.live,
        },
        workspace,
      );
      if (programs) tx.objectStore("programs").put(programs, workspace);
      else tx.objectStore("programs").delete(workspace);
      tx.objectStore("profiles").put(
        { profile: copy.profile, revision: profileRevision },
        workspace,
      );
    });
  } finally {
    storage.close();
  }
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
