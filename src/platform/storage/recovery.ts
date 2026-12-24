import { theme, locale } from "../../preferences";
import { emptyProfile, type Snapshot } from "../../profile/profile";
import type { Journal, Session } from "../../training/log";
import { tabPause } from "./pauseCheckpoint";
import {
  createId,
  openDatabase,
  result,
  undoKey,
  stores,
  transaction,
} from "./database";
import {
  BackupConflict,
  validateBackup,
  InvalidBackup,
  parseImport,
  restored,
  type Backup,
  type ImportFile,
} from "./backup";

const allStores = [...stores, "profiles"] as const;

type Stored = {
  preferences: Pick<Journal, "layout" | "favorites">;
  active: Pick<Journal, "draft" | "note" | "readiness" | "live"> & {
    revision: number;
  };
  rows: (Session & { workspace: string })[];
  programs: Journal["programs"];
  profile: Snapshot | undefined;
};

// Read the active workspace inside the transaction, even if normal initialization
// cannot validate the journal. Never treat an IndexedDB request error as empty data.
async function access<T>(
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction, workspace: string | undefined) => Promise<T>,
) {
  const db = await openDatabase(() => {});
  try {
    return await transaction(db, allStores, mode, async (tx) => {
      const marker = await result(tx.objectStore("meta").get("legacyImport"));
      if (
        marker !== undefined &&
        (typeof marker?.workspace !== "string" ||
          !marker.workspace ||
          marker.workspace === "legacyImport" ||
          marker.workspace === undoKey)
      )
        throw new Error("Invalid workspace marker");
      return work(tx, marker?.workspace);
    });
  } finally {
    db.close();
  }
}
async function readStored(
  tx: IDBTransaction,
  workspace: string,
): Promise<Stored> {
  const [preferences, active, rows, programs, profile] = await Promise.all([
    result(tx.objectStore("meta").get(workspace)),
    result(tx.objectStore("drafts").get(workspace)),
    result(tx.objectStore("sessions").index("byWorkspace").getAll(workspace)),
    result(tx.objectStore("programs").get(workspace)),
    result(tx.objectStore("profiles").get(workspace)),
  ]);
  return { preferences, active, rows, programs, profile };
}
function snapshot(data: Stored): Backup {
  const { preferences, active, rows, programs, profile } = data;
  if (
    !active ||
    (profile !== undefined &&
      (!profile || !profile.profile || !(profile.revision >= 1)))
  )
    throw new InvalidBackup();
  return validateBackup({
    format: "kchlk",
    version: 1,
    createdAt: Date.now(),
    revision: active.revision,
    profileRevision: profile?.revision ?? 0,
    profile: profile?.profile ?? emptyProfile(),
    theme: theme.value,
    locale: locale.value,
    journal: {
      ...preferences,
      draft: active.draft,
      note: active.note,
      readiness: active.readiness,
      live: active.live,
      sessions: [...rows]
        .reverse()
        .map(({ workspace: _, ...session }) => session),
      programs,
    },
  });
}

export function readBackup() {
  return access("readonly", async (tx, workspace) => {
    if (!workspace) throw new Error("Missing workspace");
    return snapshot(await readStored(tx, workspace));
  });
}

type Destination = { workspace?: string; stored?: Stored };
export type Preview = {
  file: ImportFile;
  current?: Backup;
  expected: string;
};
export class RecoveryNeedsBackup extends Error {}
export class StorageUnavailable extends Error {}

function fingerprint(destination: Destination) {
  return JSON.stringify({
    destination,
    theme: theme.value,
    locale: locale.value,
  });
}
async function destination(
  tx: IDBTransaction,
  workspace?: string,
): Promise<Destination> {
  return workspace
    ? { workspace, stored: await readStored(tx, workspace) }
    : {};
}
export async function previewImport(
  raw: string,
  recovery: boolean,
): Promise<Preview> {
  const file = parseImport(raw);
  return access("readonly", async (tx, workspace) => {
    const dest = await destination(tx, workspace);
    let current: Backup | undefined;
    try {
      if (dest.stored) current = snapshot(dest.stored);
    } catch {
      // Only a successful raw read with a failed validation can enter recovery.
    }
    if (!current) {
      if (!recovery) throw new StorageUnavailable();
      if (file.kind !== "full") throw new RecoveryNeedsBackup();
    }
    return { file, current, expected: fingerprint(dest) };
  });
}

function nextRevision(value: number | undefined) {
  if (value === undefined) return 1;
  if (!Number.isSafeInteger(value) || value < 0) return Date.now();
  if (!Number.isSafeInteger(value + 1)) throw new BackupConflict();
  return value + 1;
}
async function replace(
  tx: IDBTransaction,
  workspace: string,
  data: Stored | undefined,
  preserveProfile = false,
) {
  const history = tx.objectStore("sessions");
  const keys = await result(history.index("byWorkspace").getAllKeys(workspace));
  for (const key of keys) history.delete(key);
  for (const row of data?.rows ?? []) history.add({ ...row, workspace });
  function put(name: (typeof allStores)[number], value: unknown) {
    const store = tx.objectStore(name);
    if (value === undefined) store.delete(workspace);
    else store.put(value, workspace);
  }
  put("meta", data?.preferences);
  put("drafts", data?.active);
  put("programs", data?.programs);
  if (!preserveProfile) put("profiles", data?.profile);
}

type Undo = {
  id: string;
  before: Destination;
  workspace: string;
  revision: number;
  profileRevision: number;
  preferences: Stored["preferences"];
  theme: Backup["theme"];
  locale: Backup["locale"];
  damaged: boolean;
  journalOnly: boolean;
};
function notify(settings: Pick<Backup, "theme" | "locale">) {
  tabPause.clear();
  restored(settings);
}

export async function restoreBackup(preview: Preview) {
  const { file, expected, current } = preview;
  // Revalidate and detach UI-owned values before opening a write transaction.
  const incoming = parseImport(
    JSON.stringify(file.kind === "full" ? file.backup : file.journal),
  );
  if (incoming.kind !== file.kind || (!current && incoming.kind !== "full"))
    throw new InvalidBackup();
  const journal =
    incoming.kind === "full" ? incoming.backup.journal : incoming.journal;
  await access("readwrite", async (tx, id) => {
    const before = await destination(tx, id);
    if (fingerprint(before) !== expected) throw new BackupConflict();
    const workspace = id ?? createId();
    const meta = tx.objectStore("meta");
    const revision = nextRevision(before.stored?.active?.revision);
    const profile =
      incoming.kind === "full"
        ? {
            profile: incoming.backup.profile,
            revision: nextRevision(before.stored?.profile?.revision),
          }
        : before.stored?.profile;
    const {
      favorites,
      layout,
      draft,
      note,
      readiness,
      live,
      programs,
      sessions,
    } = journal;
    const preferences = { favorites, layout };
    const undo: Undo = {
      id: createId(),
      workspace,
      before,
      revision,
      profileRevision: profile?.revision ?? 0,
      preferences,
      theme: theme.value,
      locale: locale.value,
      damaged: !current,
      journalOnly: incoming.kind === "journal",
    };
    meta.put(undo, undoKey);
    if (!id)
      meta.add({ workspace, source: null, sessionCount: 0 }, "legacyImport");
    await replace(
      tx,
      workspace,
      {
        preferences,
        active: { revision, draft, note, readiness, live },
        profile,
        programs,
        rows: [...sessions].reverse().map((row) => ({ ...row, workspace })),
      },
      incoming.kind === "journal",
    );
    snapshot(await readStored(tx, workspace));
  });
  notify(
    incoming.kind === "full"
      ? incoming.backup
      : { theme: theme.value, locale: locale.value },
  );
}

async function undoPoint(tx: IDBTransaction, workspace?: string) {
  const meta = tx.objectStore("meta");
  const point: Undo | undefined = await result(meta.get(undoKey));
  if (!point || !workspace || point.workspace !== workspace) return;
  const active = await result(tx.objectStore("drafts").get(workspace));
  const profile = await result(tx.objectStore("profiles").get(workspace));
  const preferences = await result(meta.get(workspace));
  if (
    active?.revision !== point.revision ||
    (profile?.revision ?? 0) !== point.profileRevision ||
    JSON.stringify(preferences) !== JSON.stringify(point.preferences)
  )
    return;
  return point;
}
export function availableUndo() {
  return access("readonly", async (tx, workspace) => {
    const point = await undoPoint(tx, workspace);
    return point && { id: point.id, damaged: point.damaged };
  });
}
export async function undoRestore(id: string) {
  const settings = await access("readwrite", async (tx, workspace) => {
    const point = await undoPoint(tx, workspace);
    if (!point || point.id !== id) throw new BackupConflict();
    const previous = point.before.stored;
    // Do not make a stale tab's pre-import revision current again.
    if (previous && Number.isSafeInteger(previous.active?.revision))
      previous.active.revision = nextRevision(point.revision);
    if (
      !point.journalOnly &&
      previous?.profile &&
      Number.isSafeInteger(previous.profile.revision)
    )
      previous.profile.revision = nextRevision(point.profileRevision);
    await replace(tx, point.workspace, previous, point.journalOnly);
    if (!point.before.workspace) tx.objectStore("meta").delete("legacyImport");
    tx.objectStore("meta").delete(undoKey);
    return point.journalOnly
      ? { theme: theme.value, locale: locale.value }
      : { theme: point.theme, locale: point.locale };
  });
  notify(settings);
}
