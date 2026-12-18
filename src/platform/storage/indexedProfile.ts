import {
  emptyProfile,
  ProfileConflict,
  validProfile,
  type ProfileRepository,
  type Snapshot,
} from "../../profile/profile";
import { transaction, result } from "./database";
import type { openWorkspace } from "./workspace";
export function indexedProfile(
  storage: ReturnType<typeof openWorkspace>,
): ProfileRepository {
  let channel: BroadcastChannel | undefined;
  return {
    async read() {
      const { db, workspace } = await storage.open();
      return transaction(db, ["profiles"], "readonly", async (tx) => {
        const record: Snapshot | undefined = await result(
          tx.objectStore("profiles").get(workspace),
        );
        if (record === undefined)
          return { revision: 0, profile: emptyProfile() };
        if (
          !validProfile(record.profile) ||
          !Number.isSafeInteger(record.revision) ||
          record.revision < 1
        )
          throw new Error("Invalid stored profile");
        return record;
      });
    },
    async save(profile, expectedRevision) {
      if (!validProfile(profile)) throw new Error("Invalid profile");
      const { db, workspace } = await storage.open();
      await transaction(db, ["profiles"], "readwrite", async (tx) => {
        const store = tx.objectStore("profiles");
        const current: Snapshot | undefined = await result(
          store.get(workspace),
        );
        if ((current?.revision ?? 0) !== expectedRevision)
          throw new ProfileConflict();
        store.put({ profile, revision: expectedRevision + 1 }, workspace);
      });
      try {
        channel?.postMessage("saved");
      } catch {
        /* The transaction is already committed. */
      }
    },
    subscribe(fn) {
      try {
        channel = new BroadcastChannel("kchlk.profile");
        channel.onmessage = fn;
      } catch {
        /* Focus also refreshes. */
      }
      window.addEventListener("focus", fn);
      window.addEventListener("pageshow", fn);
      return () => {
        window.removeEventListener("focus", fn);
        window.removeEventListener("pageshow", fn);
        channel?.close();
        channel = undefined;
      };
    },
  };
}
