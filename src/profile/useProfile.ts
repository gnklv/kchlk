import {
  computed,
  shallowRef,
  ref,
  watch,
  onScopeDispose,
  type Ref,
  type InjectionKey,
} from "vue";
import {
  character,
  emptyProfile,
  setCharacter,
  ProfileConflict,
  type Snapshot,
  type ProfileRepository,
  type Profile,
} from "./profile";

export const notesKey: InjectionKey<
  Pick<
    ReturnType<typeof useProfile>,
    "snapshot" | "save" | "busy" | "ready" | "error"
  >
> = Symbol("exercise notes");
export function useProfile(
  repo: ProfileRepository,
  loading: Ref<boolean>,
  temporary: Ref<boolean>,
) {
  const snapshot = shallowRef<Snapshot>({
    profile: emptyProfile(),
    revision: 0,
  });
  const ready = ref(false),
    busy = ref(false),
    error = ref<"load" | "save" | "conflict">();
  let generation = 0;
  let refreshAfterSave = false;
  async function refresh() {
    if (loading.value) return;
    if (temporary.value) {
      ready.value = true;
      return;
    }
    if (busy.value) {
      refreshAfterSave = true;
      return;
    }
    const token = ++generation;
    try {
      const data = await repo.read();
      if (token !== generation) return;
      if (data.revision > snapshot.value.revision) snapshot.value = data;
      if (error.value === "load") error.value = undefined;
    } catch {
      if (token === generation) error.value = "load";
    } finally {
      if (token === generation) ready.value = true;
    }
  }
  watch(
    loading,
    () => {
      if (!ready.value) void refresh();
    },
    { immediate: true },
  );
  onScopeDispose(repo.subscribe(refresh));
  async function save(profile: Profile, revision: number) {
    if (!ready.value || busy.value || error.value === "load") return false;
    busy.value = true;
    generation++;
    try {
      if (!temporary.value) await repo.save(profile, revision);
      snapshot.value = { profile, revision: revision + 1 };
      error.value = undefined;
      return true;
    } catch (e) {
      error.value = e instanceof ProfileConflict ? "conflict" : "save";
      return false;
    } finally {
      busy.value = false;
      if (refreshAfterSave) {
        refreshAfterSave = false;
        void refresh();
      }
    }
  }
  async function reload() {
    error.value = undefined;
    await refresh();
  }
  const woman = computed({
    get: () => character(snapshot.value.profile) === "female",
    set: (value: boolean) => {
      const { profile, revision } = snapshot.value;
      const next = { ...profile };
      setCharacter(next, value ? "female" : "male");
      void save(next, revision);
    },
  });
  return { snapshot, refresh, reload, save, woman, ready, busy, error };
}
