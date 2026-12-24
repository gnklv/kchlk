import type { PauseCheckpoint } from "../../training/pauseCheckpoint";

const key = "kchlk.pause.v1";

// Storage can be disabled independently of IndexedDB.
function attempt<T>(fn: () => T) {
  try {
    return fn();
  } catch {
    return null;
  }
}

export const tabPause: PauseCheckpoint = {
  save: (value) => attempt(() => sessionStorage.setItem(key, value)),
  load: () => attempt(() => sessionStorage.getItem(key)),
  clear: () => attempt(() => sessionStorage.removeItem(key)),
};
