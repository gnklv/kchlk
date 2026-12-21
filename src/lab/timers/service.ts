import { history, finish, show } from "./trials";
type LabEvent = {
  data?: { type: string; id: string };
  source?: { url?: string };
  waitUntil: (promise: Promise<unknown>) => void;
};
const worker = self as unknown as {
  registration: ServiceWorkerRegistration;
  addEventListener: (
    name: "message",
    handler: (event: LabEvent) => void,
  ) => void;
};
const timers = new Map<string, () => void>();
async function schedule(id: string) {
  const trial = (await history()).find((row) => row.id === id);
  if (
    !trial ||
    trial.state !== "pending" ||
    trial.engine !== "Service Worker" ||
    timers.has(id)
  )
    return;
  await new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, Math.max(0, trial.end - Date.now()));
    timers.set(id, () => {
      clearTimeout(timer);
      resolve();
    });
  });
  timers.delete(id);
  await finish(id, (run) => show(run, async () => worker.registration));
}
worker.addEventListener("message", (event) => {
  const msg = event.data;
  if (!msg || !event.source?.url?.startsWith(worker.registration.scope)) return;
  if (msg.type === "timer-lab:start") event.waitUntil(schedule(msg.id));
  if (msg.type === "timer-lab:cancel") timers.get(msg.id)?.();
});
