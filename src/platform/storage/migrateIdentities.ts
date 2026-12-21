import {
  emptyJournal,
  validJournal,
  validLegacyJournal,
  type Journal,
} from "../../training/log";

type Allocate = () => string;

// The caller owns the decoded JSON or IndexedDB cursor value. Neither path
// ever writes generated IDs back to the original localStorage key.
export function identifyJournal(data: unknown, allocate: Allocate): Journal {
  if (!validLegacyJournal(data)) throw new Error("Invalid legacy journal");
  for (const session of data.sessions) session.id ??= allocate();
  for (const entries of [data.draft, ...data.sessions.map((s) => s.entries)]) {
    for (const entry of entries) {
      entry.entryId ??= allocate();
      for (const set of entry.sets) set.setId ??= allocate();
    }
  }
  if (!validJournal(data)) throw new Error("Invalid journal identities");
  return data;
}

// Check IDs across both cursors while retaining only the identifiers.
export function rowMigration(allocate: Allocate) {
  const workspaces = new Map<
    string,
    { entries: Set<string>; sets: Set<string> }
  >();
  function claim(ids: Set<string>, id: string) {
    if (ids.has(id)) throw new Error("Duplicate journal identity");
    ids.add(id);
  }
  return (
    store: "drafts" | "sessions",
    key: IDBValidKey,
    row: Record<string, unknown>,
  ) => {
    const isDraft = store === "drafts";
    const workspace = isDraft ? key : row.workspace;
    if (typeof workspace !== "string" || !workspace.trim())
      throw new Error("Invalid workspace");
    if (isDraft && !Number.isSafeInteger(row.revision))
      throw new Error("Invalid draft revision");
    const journal = identifyJournal(
      isDraft
        ? { ...emptyJournal(), draft: row.draft }
        : { ...emptyJournal(), sessions: [row] },
      allocate,
    );
    let seen = workspaces.get(workspace);
    if (!seen) {
      seen = { entries: new Set(), sets: new Set() };
      workspaces.set(workspace, seen);
    }
    const entries = isDraft ? journal.draft : journal.sessions[0]!.entries;
    for (const entry of entries) {
      claim(seen.entries, entry.entryId);
      for (const set of entry.sets) claim(seen.sets, set.setId);
    }
    return row;
  };
}

export function upgradeIdentities(tx: IDBTransaction, allocate: Allocate) {
  const migrate = rowMigration(allocate);
  for (const name of ["drafts", "sessions"] as const) {
    const request = tx.objectStore(name).openCursor();
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      try {
        cursor.update(migrate(name, cursor.primaryKey, cursor.value));
        cursor.continue();
      } catch {
        // Roll back every converted row and the database version together.
        tx.abort();
      }
    };
  }
}
