import { onMounted, onUnmounted, ref } from "vue";
import { localDate } from "../domain/calendar";

export function useToday() {
  const today = ref(localDate(new Date()));
  let timer: number;
  function refresh() {
    window.clearTimeout(timer);
    const now = new Date();
    today.value = localDate(now);
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    timer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
  }
  onMounted(() => {
    refresh();
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("pageshow", refresh);
  });
  onUnmounted(() => {
    window.clearTimeout(timer);
    document.removeEventListener("visibilitychange", refresh);
    window.removeEventListener("pageshow", refresh);
  });
  return today;
}
