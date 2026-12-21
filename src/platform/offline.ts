import { ref, shallowRef } from "vue";
type InstallEvent = Event & { prompt: () => Promise<void> };
const prompt = shallowRef<InstallEvent>();
const installed = ref(false);
const status = ref<"preparing" | "ready" | "failed" | "unsupported">(
  "preparing",
);
const waiting = ref(false);
export const offline = { status, waiting, installed, prompt };
export async function install() {
  const event = prompt.value;
  prompt.value = undefined;
  await event?.prompt();
}
let registration: ServiceWorkerRegistration | undefined;
async function inspect() {
  const active = registration?.active;
  if (!active) return;
  waiting.value = !!registration?.waiting;
  const channel = new MessageChannel();
  const cached = await new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(false), 5000);
    channel.port1.onmessage = (e) => {
      clearTimeout(timer);
      resolve(e.data === true);
    };
    active.postMessage("offline-status", [channel.port2]);
  }).catch(() => false);
  channel.port1.close();
  status.value = cached ? "ready" : "failed";
}
function track(worker: ServiceWorker | null) {
  if (!worker) return;
  worker.addEventListener("statechange", () => {
    if (worker.state === "activated") void inspect();
    if (worker.state === "installed" && registration?.active)
      waiting.value = true;
    if (worker.state === "redundant" && !registration?.active)
      status.value = "failed";
  });
}
export async function startOffline() {
  installed.value = matchMedia("(display-mode: standalone)").matches;
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    prompt.value = e as InstallEvent;
  });
  window.addEventListener("appinstalled", () => {
    installed.value = true;
    prompt.value = undefined;
  });
  if (!("serviceWorker" in navigator)) {
    status.value = "unsupported";
    return;
  }
  try {
    // A cold offline launch can query the current worker without waiting for a
    // network update check. Navigations already trigger browser update checks.
    const scope = new URL(import.meta.env.BASE_URL, location.href);
    const script = new URL("sw.js", scope).href;
    const existing = await navigator.serviceWorker.getRegistration(scope.href);
    registration =
      existing?.scope === scope.href && existing.active?.scriptURL === script
        ? existing
        : await navigator.serviceWorker.register(script, {
            updateViaCache: "none",
          });
    registration.addEventListener("updatefound", () =>
      track(registration!.installing),
    );
    track(registration.installing);
    track(registration.waiting);
    navigator.serviceWorker.addEventListener("controllerchange", inspect);
    window.addEventListener("pageshow", inspect);
    window.addEventListener("online", inspect);
    if (registration.active) await inspect();
    else if (!registration.installing && !registration.waiting)
      status.value = "failed";
  } catch {
    status.value = "failed";
  }
}
