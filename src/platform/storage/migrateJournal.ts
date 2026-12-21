import { identifyJournal } from "./migrateIdentities";
import { emptyJournal, type Journal } from "../../training/log";
import { InvalidLegacy } from "../../training/journalRepository";
import { createId, result, transaction, stores } from "./database";
export const legacyKey = "kchlk.journal.v1";
type Marker = {
  workspace: string;
  source: string | null;
  sessionCount: number;
};
export function legacyJournal(raw: string | null): Journal {
  if (raw === null) return emptyJournal();
  try {
    return identifyJournal(JSON.parse(raw), createId);
  } catch {
    /* Keep unreadable data intact. */
  }
  throw new InvalidLegacy();
}
async function fingerprint(raw: string | null) {
  if (raw === null) return null;
  if (!crypto.subtle) return "unavailable";
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(raw),
  );
  return Array.from(new Uint8Array(digest), (x) =>
    x.toString(16).padStart(2, "0"),
  ).join("");
}
export async function initializeJournal(db: IDBDatabase) {
  let raw: string | null;
  try {
    raw = localStorage.getItem(legacyKey);
  } catch {
    const existing: Marker | undefined = await transaction(
      db,
      ["meta"],
      "readonly",
      (tx) => result(tx.objectStore("meta").get("legacyImport")),
    );
    if (existing)
      return { workspace: existing.workspace, legacyChanged: false };
    throw new InvalidLegacy();
  }
  const source = await fingerprint(raw);
  const marker = await transaction(db, stores, "readwrite", async (tx) => {
    const meta = tx.objectStore("meta");
    // Recheck inside the same transaction as the inserts, including across tabs.
    const imported: Marker | undefined = await result(meta.get("legacyImport"));
    if (imported) return imported;
    const journal = legacyJournal(raw);
    const workspace = createId();
    const marker: Marker = {
      workspace,
      source,
      sessionCount: journal.sessions.length,
    };
    meta.add(
      { layout: journal.layout, favorites: journal.favorites },
      workspace,
    );
    tx.objectStore("drafts").add(
      { revision: 0, draft: journal.draft },
      workspace,
    );
    if (journal.programs)
      tx.objectStore("programs").add(journal.programs, workspace);
    const sessions = tx.objectStore("sessions");
    // Sequence keys preserve ties and clock changes in newest-first legacy data.
    for (const session of [...journal.sessions].reverse())
      sessions.add({ ...session, workspace });
    meta.add(marker, "legacyImport");
    return marker;
  });
  return {
    workspace: marker.workspace,
    legacyChanged: raw !== null && marker.source !== source,
  };
}
