import { onMounted, onScopeDispose, shallowRef } from "vue";

// Recompute from wall time after suspensions. No periodic storage writes.
export function useNow() {
  const now = shallowRef(Date.now());
  let interval: number | undefined;
  const tick = () => {
    now.value = Date.now();
  };
  function sync() {
    window.clearInterval(interval);
    tick();
    if (!document.hidden) interval = window.setInterval(tick, 500);
  }
  onMounted(() => {
    sync();
    document.addEventListener("visibilitychange", sync);
    window.addEventListener("pageshow", sync);
  });
  onScopeDispose(() => {
    window.clearInterval(interval);
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pageshow", sync);
  });
  return now;
}
