import { upgradeIdentities } from "./migrateIdentities";
import { UpgradeBlocked } from "../../training/journalRepository";
export const stores = ["meta", "drafts", "sessions", "programs"] as const;
type Store = (typeof stores)[number] | "profiles";
const upgrades = [
  (db: IDBDatabase) => {
    db.createObjectStore("meta");
    db.createObjectStore("drafts");
    const sessions = db.createObjectStore("sessions", { autoIncrement: true });
    sessions.createIndex("byWorkspace", "workspace");
    sessions.createIndex("byId", ["workspace", "id"], { unique: true });
  },
  (db: IDBDatabase) => {
    db.createObjectStore("profiles");
  },
  (_db: IDBDatabase, tx: IDBTransaction) => upgradeIdentities(tx, createId),
  (db: IDBDatabase) => {
    db.createObjectStore("programs");
  },
];
export function openDatabase(onClose: () => void) {
  return new Promise<IDBDatabase>((resolve, reject) => {
    const request = indexedDB.open("kchlk", upgrades.length);
    let blocked = false;
    request.onblocked = () => {
      blocked = true;
      reject(new UpgradeBlocked());
    };
    request.onupgradeneeded = (e) => {
      if (blocked) {
        request.transaction!.abort();
        return;
      }
      for (const upgrade of upgrades.slice(e.oldVersion))
        upgrade(request.result, request.transaction!);
    };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) {
        db.close();
        return;
      }
      db.onversionchange = () => {
        db.close();
        onClose();
      };
      db.onclose = onClose;
      resolve(db);
    };
  });
}
export function result<T>(request: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
// Only await IDB requests in work. A successful request may still be rolled back.
export async function transaction<T>(
  db: IDBDatabase,
  names: readonly Store[],
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction) => Promise<T>,
): Promise<T> {
  const tx = db.transaction([...names], mode);
  const done = new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("Transaction aborted"));
  });
  try {
    const value = await work(tx);
    await done;
    return value;
  } catch (error) {
    try {
      tx.abort();
    } catch {
      /* Already aborted. */
    }
    await done.catch(() => {});
    throw error;
  }
}
export const undoKey = "lastRestore";

// Remove the previous import's local recovery point only if the edit commits.
export function commitEdit(
  db: IDBDatabase,
  names: readonly Store[],
  work: (tx: IDBTransaction) => Promise<void>,
) {
  return transaction(
    db,
    names.includes("meta") ? names : [...names, "meta"],
    "readwrite",
    (tx) => {
      tx.objectStore("meta").delete(undoKey);
      return work(tx);
    },
  );
}

export function createId() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
