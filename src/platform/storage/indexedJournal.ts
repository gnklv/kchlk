import { validJournal, type Journal, type Session } from "../../training/log";
import {
  DraftConflict,
  type JournalRepository,
  type JournalWrite,
} from "../../training/journalRepository";
import { openDatabase, result, stores, transaction } from "./database";
import { initializeJournal } from "./migrateJournal";

type Preferences = Pick<Journal, "layout" | "favorites">;
type Draft = { revision: number; draft: Journal["draft"] };

export function indexedJournal(): JournalRepository {
  let connection: ReturnType<typeof connect> | undefined;
  let channel: BroadcastChannel | undefined;
  let notify = () => {};
  async function connect() {
    const db = await openDatabase(() => {
      connection = undefined;
      notify();
    });
    try {
      return { db, ...(await initializeJournal(db)) };
    } catch (e) {
      db.close();
      throw e;
    }
  }
  function open() {
    return (connection ??= connect().catch((e) => {
      connection = undefined;
      throw e;
    }));
  }
  async function read() {
    const { db, workspace, legacyChanged } = await open();
    return transaction(db, stores, "readonly", async (tx) => {
      const [prefs, active, rows]: [Preferences, Draft, Session[]] =
        await Promise.all([
          result(tx.objectStore("meta").get(workspace)),
          result(tx.objectStore("drafts").get(workspace)),
          result(
            tx.objectStore("sessions").index("byWorkspace").getAll(workspace),
          ),
        ]);
      const journal = {
        ...prefs,
        draft: active.draft,
        sessions: rows.reverse(),
      };
      if (!validJournal(journal) || !Number.isSafeInteger(active.revision))
        throw new Error("Invalid stored journal");
      return { journal, revision: active.revision, legacyChanged };
    });
  }
  async function commit(write: JournalWrite, expectedRevision: number) {
    const { db, workspace } = await open();
    if (write.kind === "draft") {
      await transaction(
        db,
        write.completed ? ["drafts", "sessions"] : ["drafts"],
        "readwrite",
        async (tx) => {
          const drafts = tx.objectStore("drafts");
          const active: Draft = await result(drafts.get(workspace));
          if (active.revision !== expectedRevision) throw new DraftConflict();
          if (write.completed)
            tx.objectStore("sessions").add({ ...write.completed, workspace });
          drafts.put(
            { revision: active.revision + 1, draft: write.draft },
            workspace,
          );
        },
      );
    } else {
      await transaction(db, ["meta"], "readwrite", async (tx) => {
        const meta = tx.objectStore("meta");
        const prefs: Preferences = await result(meta.get(workspace));
        if (write.kind === "layout") prefs.layout = write.layout;
        else {
          const favorites = new Set(prefs.favorites);
          if (write.selected) favorites.add(write.id);
          else favorites.delete(write.id);
          prefs.favorites = [...favorites];
        }
        meta.put(prefs, workspace);
      });
    }
    try {
      channel?.postMessage("updated");
    } catch {
      /* Already committed. */
    }
  }
  function subscribe(refresh: () => void) {
    notify = refresh;
    try {
      channel = new BroadcastChannel("kchlk.journal");
      channel.onmessage = refresh;
    } catch {
      /* Recheck on focus without cross-tab messaging. */
    }
    window.addEventListener("focus", refresh);
    window.addEventListener("pageshow", refresh);
    return () => {
      window.removeEventListener("focus", refresh);
      window.removeEventListener("pageshow", refresh);
      channel?.close();
      channel = undefined;
      notify = () => {};
    };
  }
  function close() {
    void connection?.then(({ db }) => db.close()).catch(() => {});
    connection = undefined;
  }
  return { read, commit, subscribe, close };
}
