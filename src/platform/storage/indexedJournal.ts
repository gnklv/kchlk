import { validRating, validNote } from "../../training/sessionRatings";
import { checkProgramWrite, sameCompletion } from "./programWrite";
import { validJournal, type Journal, type Session } from "../../training/log";
import {
  DraftConflict,
  type JournalRepository,
  type JournalWrite,
} from "../../training/journalRepository";
import { result, stores, transaction } from "./database";
import { openWorkspace } from "./workspace";

type Preferences = Pick<Journal, "layout" | "favorites">;
type Draft = {
  revision: number;
  readiness?: number;
  note?: string;
  draft: Journal["draft"];
  live?: Journal["live"];
};

export function indexedJournal(storage = openWorkspace()): JournalRepository {
  let channel: BroadcastChannel | undefined;
  const { open, close } = storage;
  async function read() {
    const { db, workspace, legacyChanged } = await open();
    return transaction(db, stores, "readonly", async (tx) => {
      const [prefs, active, rows, programs]: [
        Preferences,
        Draft,
        Session[],
        Journal["programs"],
      ] = await Promise.all([
        result(tx.objectStore("meta").get(workspace)),
        result(tx.objectStore("drafts").get(workspace)),
        result(
          tx.objectStore("sessions").index("byWorkspace").getAll(workspace),
        ),
        result(tx.objectStore("programs").get(workspace)),
      ]);
      const journal = {
        ...prefs,
        draft: active.draft,
        live: active.live,
        readiness: active.readiness,
        note: active.note,
        sessions: rows.reverse(),
        ...(programs === undefined ? {} : { programs }),
      };
      if (!validJournal(journal) || !Number.isSafeInteger(active.revision))
        throw new Error("Invalid stored journal");
      return { journal, revision: active.revision, legacyChanged };
    });
  }
  async function commit(write: JournalWrite, expectedRevision: number) {
    const { db, workspace } = await open();
    if (write.kind === "exertion" || write.kind === "note") {
      if (
        write.kind === "note"
          ? !validNote(write.value)
          : !validRating(write.value, 10)
      )
        throw new Error("Invalid session feedback");
      await transaction(db, ["drafts", "sessions"], "readwrite", async (tx) => {
        const drafts = tx.objectStore("drafts");
        const active: Draft = await result(drafts.get(workspace));
        if (active.revision !== expectedRevision) throw new DraftConflict();
        const cursor = await result(
          tx
            .objectStore("sessions")
            .index("byId")
            .openCursor([workspace, write.id]),
        );
        if (!cursor) throw new DraftConflict();
        const session = { ...cursor.value };
        if (write.value === undefined) delete session[write.kind];
        else session[write.kind] = write.value;
        await result(cursor.update(session));
        drafts.put({ ...active, revision: active.revision + 1 }, workspace);
      });
    } else if (write.kind === "draft") {
      if (
        !validRating(write.readiness, 5) ||
        !validNote(write.note) ||
        !validNote(write.completed?.note) ||
        (!write.draft.length &&
          (write.readiness !== undefined || write.note !== undefined))
      )
        throw new Error("Invalid draft feedback");
      await transaction(
        db,
        write.completed
          ? ["drafts", "sessions", "programs"]
          : write.programs
            ? ["drafts", "programs"]
            : ["drafts"],
        "readwrite",
        async (tx) => {
          const drafts = tx.objectStore("drafts");
          const active: Draft = await result(drafts.get(workspace));
          const programs: Journal["programs"] =
            write.programs || write.completed
              ? await result(tx.objectStore("programs").get(workspace))
              : undefined;
          if (active.revision !== expectedRevision) {
            // Only acknowledge a retry while this commit is still the current draft revision.
            if (
              write.completed?.id &&
              write.completed.program &&
              active.revision === expectedRevision + 1 &&
              !active.draft.length
            ) {
              const stored = await result(
                tx
                  .objectStore("sessions")
                  .index("byId")
                  .get([workspace, write.completed.id]),
              );
              if (sameCompletion(programs, write, stored)) return;
            }
            throw new DraftConflict();
          }
          checkProgramWrite(
            programs,
            active.draft,
            write,
            active.live,
            active.readiness,
            active.note,
          );
          if (write.programs)
            tx.objectStore("programs").put(write.programs, workspace);
          if (write.completed)
            tx.objectStore("sessions").add({ ...write.completed, workspace });
          drafts.put(
            {
              revision: active.revision + 1,
              draft: write.draft,
              live: write.live,
              readiness: write.readiness,
              note: write.note,
            },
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
    storage.onClose(refresh);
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
      storage.onClose(() => {});
    };
  }
  return { read, commit, subscribe, close };
}
