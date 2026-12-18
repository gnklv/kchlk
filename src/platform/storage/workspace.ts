import { openDatabase } from "./database";
import { initializeJournal } from "./migrateJournal";
export function openWorkspace() {
  let connection: ReturnType<typeof connect> | undefined;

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
  function close() {
    void connection?.then(({ db }) => db.close()).catch(() => {});
    connection = undefined;
  }
  return {
    open,
    close,
    onClose(fn: () => void) {
      notify = fn;
    },
  };
}
