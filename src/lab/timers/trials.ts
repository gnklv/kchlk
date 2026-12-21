export const engines = ["Main Thread", "Web Worker", "Service Worker"] as const;
export const durations = [15, 30, 60, 90, 120, 180] as const;
export type Trial = {
  id: string;
  engine: (typeof engines)[number];
  scenario: "open" | "background" | "locked";
  seconds: (typeof durations)[number];
  start: number;
  end: number;
  notify: boolean;
  ru: boolean;
  standalone: boolean;
  offline: boolean;
  state: "pending" | "cancelled" | "failed" | "fired";
  fired?: number;
  requestedAt?: number;
  hidden?: number;
  returned?: number;
  notification?: "requested" | "accepted" | "failed" | "stale";
  observed?: "phone" | "watch" | "none" | "late";
};
export function fire(run: Trial, now: number) {
  if (run.state !== "pending") return false;
  run.fired = now;
  run.state = "fired";
  if (run.notify)
    run.notification = now - run.end > 10000 ? "stale" : "requested";
  return true;
}
export function changeVisibility(run: Trial, hidden: boolean, now: number) {
  if (hidden && run.state === "pending" && !run.hidden) run.hidden = now;
  if (!hidden && run.hidden && !run.returned) run.returned = now;
}
export function delay(run: Trial) {
  return run.fired === undefined ? undefined : run.fired - run.end;
}

// Separate from the workout journal. All three contexts serialize updates here.
let connection: Promise<IDBDatabase> | undefined;
function database() {
  if (!connection)
    connection = new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open("kchlk-timer-lab", 1);
      open.onupgradeneeded = () =>
        open.result.createObjectStore("trials", { keyPath: "id" });
      open.onerror = () => reject(open.error);
      open.onsuccess = () => {
        open.result.onclose = () => {
          connection = undefined;
        };
        resolve(open.result);
      };
    });
  return connection;
}
export async function history() {
  const db = await database();
  return new Promise<Trial[]>((resolve, reject) => {
    const request = db.transaction("trials").objectStore("trials").getAll();
    request.onsuccess = () =>
      resolve((request.result as Trial[]).sort((a, b) => b.start - a.start));
    request.onerror = () => reject(request.error);
  });
}
export async function update(id: string, edit: (run: Trial) => void) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("trials", "readwrite");
    const store = tx.objectStore("trials");
    const req = store.get(id);
    req.onsuccess = () => {
      const run = req.result as Trial | undefined;
      if (run) {
        edit(run);
        store.put(run);
      }
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
export async function insert(run: Trial) {
  const db = await database();
  return new Promise<void>((resolve, reject) => {
    const tx = db.transaction("trials", "readwrite");
    const store = tx.objectStore("trials");
    const req = store.getAll();
    req.onsuccess = () => {
      const rows = req.result as Trial[];
      if (rows.some((r) => r.state === "pending")) {
        tx.abort();
        return;
      }
      for (const row of rows.sort((a, b) => b.start - a.start).slice(99))
        store.delete(row.id);
      store.add(run);
    };
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error);
  });
}
export async function finish(
  id: string,
  notify: (trial: Trial) => Promise<void>,
) {
  const at = Date.now();
  let send: Trial | undefined;
  await update(id, (run) => {
    if (fire(run, at) && run.notification === "requested") send = run;
  });
  if (send) await notify(send);
}
export async function show(
  run: Trial,
  registration: () => Promise<ServiceWorkerRegistration | undefined>,
) {
  const id = run.id;
  const at = Date.now();
  if (at - run.end > 10000) {
    await update(id, (row) => (row.notification = "stale"));
    return;
  }

  try {
    const reg = await registration();
    if (!reg) throw Error();
    await reg.showNotification(
      run.ru ? "KCHLK · Отдых закончен" : "KCHLK · Rest complete",
      {
        body: run.engine + " · " + run.seconds + (run.ru ? " с" : " s"),
        tag: "kchlk-lab-" + id,
        data: { timerLab: id },
      },
    );
  } catch {
    await update(id, (row) => {
      row.notification = "failed";
      row.requestedAt = at;
    });
    return;
  }
  await update(id, (row) => {
    row.notification = "accepted";
    row.requestedAt = at;
  });
}
