import { ref, reactive, watch } from "vue";
import { emptyJournal, validJournal } from "./log";
const key = "kchlk.journal.v1";
export function useJournal() {
  const unavailable = ref(false);
  function read() {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) return emptyJournal();
      const data: unknown = JSON.parse(raw);
      if (validJournal(data)) return data;
    } catch {
      /* Storage is optional. */
    }
    unavailable.value = true;
    return emptyJournal();
  }
  const journal = reactive(read());
  // Never overwrite an unreadable journal with a blank one.
  if (!unavailable.value)
    watch(journal, () => {
      try {
        localStorage.setItem(key, JSON.stringify(journal));
        unavailable.value = false;
      } catch {
        unavailable.value = true;
      }
    });
  return { journal, unavailable };
}
