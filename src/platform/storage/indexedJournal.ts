import { validRating, validNote } from "../../training/sessionRatings";
import { checkProgramWrite, sameCompletion } from "./programWrite";
import { validJournal, type Journal, type Session } from "../../training/log";
import {
  DraftConflict,
  type JournalRepository,
  type JournalWrite,
} from "../../training/journalRepository";
import { result, stores, transaction, commitEdit } from "./database";
import { openWorkspace } from "./workspace";

type Preferences = Pick<Journal, "layout" | "favorites">;
type Draft = {
  revision: number;
  history?: { at: number; since: number };
  readiness?: number;
  note?: string;
  draft: Journal["draft"];
  live?: Journal["live"];
};

// Undo and older writers can carry forward an obsolete marker. Only trust
// one explicitly written for the current draft revision.
function historyRevision({ history, revision }: Draft) {
  return history &&
    history.at === revision &&
    Number.isSafeInteger(history.since) &&
    history.since >= 0 &&
    history.since < revision
    ? history.since
    : revision;
}

export function indexedJournal(storage = openWorkspace()): JournalRepository {
  let channel: BroadcastChannel | undefined;
  const { open, close } = storage;
  let cache:
    | {
        db: IDBDatabase;
        workspace: string;
        since: number;
        revision: number;
        journal: Journal;
      }
    | undefined;
  async function read() {
    const { db, workspace, legacyChanged } = await open();
    const snapshot = await transaction(db, stores, "readonly", async (tx) => {
      const [prefs, active]: [Preferences, Draft] = await Promise.all([
        result(tx.objectStore("meta").get(workspace)),
        result(tx.objectStore("drafts").get(workspace)),
      ]);
      const { revision } = active;
      const since = historyRevision(active);
      const previous =
        cache?.db === db &&
        cache.workspace === workspace &&
        cache.since === since
          ? cache
          : undefined;
      if (
        previous &&
        previous.revision === revision &&
        prefs.layout === previous.journal.layout &&
        Array.isArray(prefs.favorites) &&
        prefs.favorites.length === previous.journal.favorites.length &&
        prefs.favorites.every((id, i) => id === previous.journal.favorites[i])
      )
        return { journal: previous.journal, revision, since };
      const [sessions, programs]: [Session[], Journal["programs"]] = previous
        ? [previous.journal.sessions, previous.journal.programs]
        : await Promise.all([
            result(
              tx.objectStore("sessions").index("byWorkspace").getAll(workspace),
            ).then((rows) => rows.reverse()),
            result(tx.objectStore("programs").get(workspace)),
          ]);
      const journal = {
        ...prefs,
        draft: active.draft,
        live: active.live,
        readiness: active.readiness,
        note: active.note,
        sessions,
        ...(programs === undefined ? {} : { programs }),
      };
      if (!validJournal(journal) || !Number.isSafeInteger(revision))
        throw new Error("Invalid stored journal");
      return { journal, revision, since };
    });
    cache = { db, workspace, ...snapshot };
    return {
      journal: snapshot.journal,
      revision: snapshot.revision,
      legacyChanged,
    };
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
      await commitEdit(db, ["drafts", "sessions"], async (tx) => {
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
        drafts.put(
          { ...active, history: undefined, revision: active.revision + 1 },
          workspace,
        );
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
      await commitEdit(
        db,
        write.completed
          ? ["drafts", "sessions", "programs"]
          : write.programs
            ? ["drafts", "programs"]
            : ["drafts"],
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
              history:
                write.completed || write.programs
                  ? undefined
                  : { at: active.revision + 1, since: historyRevision(active) },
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
      await commitEdit(db, ["meta"], async (tx) => {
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
