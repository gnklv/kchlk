<script setup lang="ts">
import {
  defineAsyncComponent,
  provide,
  computed,
  ref,
  nextTick,
  watch,
} from "vue";
import { provideReplacements } from "./programs/presentation/replacementContext";
import { trainingFor } from "./profile/gyms";
import BrandLogo from "./BrandLogo.vue";
import JournalConflict from "./training/JournalConflict.vue";
import PreferencesMenu from "./PreferencesMenu.vue";
import { locale, t } from "./preferences";
import UiNavigation from "./ui/UiNavigation.vue";
import UiButton from "./ui/UiButton.vue";
import Catalog from "./catalog/Catalog.vue";
import ExerciseDetail from "./catalog/ExerciseDetail.vue";
import Favorite from "./catalog/Favorite.vue";
import RestBar from "./training/RestBar.vue";
import RepeatWorkout from "./training/RepeatWorkout.vue";
import type { ProgramInput } from "./programs/domain/program";
import type { Session } from "./training/log";
import Workout from "./training/Workout.vue";
import RecoveryMap from "./programs/presentation/RecoveryMap.vue";
import HistoryLog from "./training/HistoryLog.vue";
import { useJournal } from "./training/useJournal";
import { tabPause } from "./platform/storage/pauseCheckpoint";
import { indexedJournal } from "./platform/storage/indexedJournal";
import { createId } from "./platform/storage/database";
import { legacyKey } from "./platform/storage/migrateJournal";
import { useNavigation } from "./navigation";
import type { ExerciseId } from "./exercises/library";
import "./style.css";
import ProfileDialog from "./profile/ProfileDialog.vue";
import UiIcon from "./ui/UiIcon.vue";
import { notesKey, useProfile } from "./profile/useProfile";
import { openWorkspace } from "./platform/storage/workspace";
import { indexedProfile } from "./platform/storage/indexedProfile";
const storage = openWorkspace();
const { route, open, back, go, switchVariant } = useNavigation();
const {
  journal,
  loading,
  saving,
  finishing,
  legacyChanged,
  problem,
  favorite,
  layout,
  add,
  repeat,
  repeatSession,
  advise,
  group,
  warmup,
  append,
  remove,
  update,
  complete,
  setNote,
  setReadiness,
  setExertion,
  control,
  program,
  retry,
  reload,
  temporary,
  continueInMemory,
} = useJournal(
  indexedJournal(storage),
  createId,
  () => trainingFor(snapshot.value.profile).gym,
  () => busy.value,
  tabPause,
);
const errorText = computed(() => ({
  conflict: t(
    "Тренировка изменена в другой вкладке. Ввод на этом экране не сохранён.",
    "Workout changed in another tab. Edits here are unsaved.",
  ),
  invalid: t(
    "Не удалось прочитать старый журнал. Исходные данные сохранены.",
    "Cannot read the old journal. Original data is intact.",
  ),
  blocked: t(
    "Закрой другие вкладки KCHLK для обновления базы.",
    "Close other KCHLK tabs to upgrade storage.",
  ),
  storage: loading.value
    ? t(
        "Не удалось открыть журнал. Восстановление — в настройках.",
        "Cannot open journal. Recovery is in Settings.",
      )
    : t(
        "Ошибка хранилища. Изменения могут быть не сохранены.",
        "Storage error. Changes may be unsaved.",
      ),
}));
async function discard() {
  const restored = await reload();
  if (restored) {
    replay.value = undefined;
    summaryId.value = undefined;
    await nextTick();
    document
      .querySelector<HTMLButtonElement>(".shell nav button[aria-current]")
      ?.focus();
  }
  return restored;
}
function download(legacy: boolean) {
  try {
    const data = legacy
      ? localStorage.getItem(legacyKey)
      : JSON.stringify(journal.value);
    if (!data) throw new Error();
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([data], { type: "application/json" }),
    );
    a.download = legacy ? "kchlk-legacy.json" : "kchlk-journal.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  } catch {
    alert(t("Данные недоступны", "Data unavailable"));
  }
}
const WorkoutSummary = defineAsyncComponent(
  () => import("./training/WorkoutSummary.vue"),
);
const summaryId = ref<string>();
const summary = computed(() =>
  summaryId.value
    ? journal.value.sessions.find((s) => s.id === summaryId.value)
    : undefined,
);
const historyHeading = ref<HTMLHeadingElement>();
async function closeSummary() {
  summaryId.value = undefined;
  await nextTick();
  // A freshly completed workout has no surviving history trigger.
  if (
    route.value.page === "history" &&
    document.activeElement === document.body
  )
    historyHeading.value?.focus();
}
const historyLog = ref<InstanceType<typeof HistoryLog>>();
async function revealRecord(id: string) {
  summaryId.value = undefined;
  await nextTick();
  historyLog.value?.reveal(id);
}
const replay = ref<Session>();
function showWorkout() {
  replay.value = undefined;
  go("workout");
  nextTick(() => workout.value?.scrollTo(0, 0));
}
async function copyWorkout(ids: string[], start: boolean) {
  if (await repeatSession(ids, start)) showWorkout();
}
async function saveFromHistory(input: ProgramInput) {
  if (await program({ kind: "save", input })) showWorkout();
}
async function finishWorkout() {
  if (await complete()) {
    summaryId.value = journal.value.sessions[0]?.id;
    go("history");
  }
}
const positions = new Map<ExerciseId, { angle: number; cycle: number }>();
const profileState = useProfile(indexedProfile(storage), loading, temporary);
provide(notesKey, profileState);
const { snapshot, woman, ready, busy, error: profileError } = profileState;
const recovery = computed(
  () =>
    !temporary.value &&
    ((loading.value &&
      (problem.value === "storage" || problem.value === "invalid")) ||
      (!problem.value && profileError.value === "load")),
);
const training = computed(() =>
  trainingFor(
    snapshot.value.profile,
    journal.value.draft.length
      ? (journal.value.draft[0]?.gym?.id ?? null)
      : undefined,
  ),
);
const workoutGym = computed(
  () => training.value.gym ?? journal.value.draft[0]?.gym,
);
// Retain the last page and its scroll position without subscribing to hidden edits.
function currentHistory() {
  return { journal: journal.value, gym: workoutGym.value, woman: woman.value };
}
const historyView = computed<ReturnType<typeof currentHistory> | undefined>(
  (previous) => (route.value.page === "history" ? currentHistory() : previous),
);
provideReplacements(journal, () =>
  profileError.value ? undefined : training.value,
);
async function switchGym(id?: string) {
  const { profile, revision } = snapshot.value;
  if (
    !journal.value.draft.length &&
    !busy.value &&
    !finishing.value &&
    !saving.value
  )
    await profileState.save({ ...profile, activeGymId: id }, revision);
}
const showProfile = ref(false);
const first = ref(false);
watch(
  ready,
  () => {
    if (
      profileError.value ||
      temporary.value ||
      snapshot.value.revision ||
      route.value.exercise ||
      route.value.page === "history" ||
      journal.value.draft.length
    )
      return;
    first.value = true;
    showProfile.value = true;
  },
  { once: true },
);
async function closeProfile(browse = false) {
  if (first.value && !snapshot.value.revision && !profileError.value)
    await profileState.save(snapshot.value.profile, 0);
  first.value = false;
  showProfile.value = false;
  if (browse) go("exercises");
}
watch(route, () => {
  replay.value = undefined;
  if (showProfile.value) void closeProfile();
});
const starred = ref(false);
const workout = ref<HTMLElement>();
watch(
  () => journal.value.live?.entryId,
  async () => {
    await nextTick();
    workout.value?.scrollTo(0, 0);
  },
);
const items = computed(
  () =>
    [
      {
        id: "workout",
        icon: "workout",
        label: t("Тренировка", "Workout"),
        breakAt: locale.value === "ru" ? 5 : 4,
        count: journal.value.draft.length,
      },
      {
        id: "exercises",
        icon: "exercises",
        label: t("Упражнения", "Exercises"),
        breakAt: locale.value === "ru" ? 5 : 4,
      },
      { id: "history", icon: "history", label: t("История", "History") },
    ] as const,
);
async function scrollToEntry(entryId: string | undefined) {
  if (!entryId) return;
  await nextTick();
  const screen = workout.value;
  if (!screen || route.value.page !== "workout") return;
  if (!journal.value.live && journal.value.draft.length === 1) {
    screen.scrollTo(0, 0);
    const start = screen.querySelector<HTMLButtonElement>(
      "[data-workout-start]",
    );
    start?.focus({ preventScroll: true });
    start?.scrollIntoView({ block: "nearest" });
    return;
  }
  const card = Array.from(
    screen.querySelectorAll<HTMLElement>("[data-entry-id]"),
  ).find((el) => el.dataset.entryId === entryId);
  const technique = card?.querySelector<HTMLButtonElement>("[data-technique]");
  technique?.focus({ preventScroll: true });
  if (journal.value.live) technique?.scrollIntoView({ block: "nearest" });
  else card?.scrollIntoView({ block: "start" });
}
function train(id: ExerciseId) {
  const entryId = add(id);
  if (!entryId) return;
  go("workout");
  void scrollToEntry(entryId);
}
</script>
<template>
  <div
    class="shell"
    :aria-busy="saving || finishing || (loading && !problem)"
    :inert="finishing"
  >
    <header class="row">
      <BrandLogo /><Favorite
        v-if="route.page === 'exercises'"
        class="round"
        :active="starred"
        :label="t('Избранное', 'Favorites')"
        @click="starred = !starred"
      /><PreferencesMenu
        :recovery
        :backup-disabled="
          (!recovery && (loading || !ready || !!problem || !!profileError)) ||
          temporary ||
          finishing ||
          saving ||
          busy
        "
      />
      <button
        class="round"
        :aria-label="t('Профиль', 'Profile')"
        aria-haspopup="dialog"
        :disabled="!ready || busy || !!problem"
        @click="showProfile = true"
      >
        <UiIcon name="person" />
      </button>
    </header>
    <JournalConflict
      v-if="problem === 'conflict'"
      :reload="discard"
      @download="download(false)"
    />
    <small v-else-if="problem" role="alert">
      {{ errorText[problem] }}
      <button class="plain" @click="retry">
        {{ t("Повторить", "Retry") }}
      </button>
      <button
        v-if="!loading || problem === 'invalid'"
        class="plain"
        @click="download(loading)"
      >
        {{ t("Скачать копию", "Download copy") }}
      </button>
      <button v-if="loading" class="plain" @click="continueInMemory">
        {{ t("Открыть без сохранения", "Continue without saving") }}
      </button>
    </small>
    <small v-else-if="temporary" role="status"
      >{{
        t(
          "Временный журнал. Скачай копию до перезагрузки. Позже открой её в настройках.",
          "Temporary journal. Download before reloading, then import in Settings.",
        )
      }}
      <button class="plain" @click="download(false)">
        {{ t("Скачать копию", "Download copy") }}
      </button></small
    >
    <small v-else-if="loading" role="status">{{
      t("Открываем журнал…", "Opening journal…")
    }}</small>
    <small v-else-if="legacyChanged" role="alert"
      >{{
        t(
          "Старый журнал изменился после переноса.",
          "Legacy journal changed after migration.",
        )
      }}
      <button class="plain" @click="download(true)">
        {{ t("Скачать оригинал", "Download original") }}
      </button></small
    >
    <small v-if="profileError && !showProfile" role="alert"
      >{{
        t(
          "Ошибка профиля. Проверь данные в настройках.",
          "Profile error. Check the saved version.",
        )
      }}
      <button class="plain" @click="profileState.reload">
        {{ t("Обновить", "Refresh") }}
      </button></small
    >
    <template v-if="!loading && ready">
      <ProfileDialog
        v-if="showProfile"
        :state="profileState"
        :first
        @close="closeProfile"
      />
      <main v-show="route.page === 'exercises'">
        <Catalog
          @layout="layout"
          :woman
          :preferences="snapshot.profile.sex ? training : undefined"
          :journal
          v-model:starred="starred"
          @open="open"
          @favorite="favorite"
        />
      </main>
      <main v-show="route.page === 'workout'" ref="workout">
        <Workout
          :gyms="snapshot.profile.gyms"
          :gym-busy="busy || !!profileError"
          @gym="switchGym"
          :preferences="
            snapshot.profile.sex && !profileError ? training : undefined
          "
          :temporary
          :disabled="!!problem || finishing || saving || busy"
          :storage-error="problem ? errorText[problem] : undefined"
          @control="control"
          @program="program"
          :woman
          :journal
          @open="open"
          @catalog="go('exercises')"
          @finish="finishWorkout"
          @note="setNote"
          @readiness="setReadiness"
          @repeat="scrollToEntry(repeat($event))"
          @advise="advise"
          @group="group"
          @warmup="warmup"
          @append="append"
          @remove="remove"
          @update="update"
        />
      </main>
      <main v-show="route.page === 'history'">
        <h1 ref="historyHeading" tabindex="-1">
          {{ t("История", "History") }}
        </h1>
        <template v-if="historyView">
          <RecoveryMap
            v-if="historyView.journal.sessions.length"
            :sessions="historyView.journal.sessions"
            :programs="historyView.journal.programs"
            :woman="historyView.woman"
          />
          <HistoryLog
            ref="historyLog"
            :gym="historyView.gym"
            :journal="historyView.journal"
            @repeat="replay = $event"
            @summary="summaryId = $event.id"
            @open="open"
          /><UiButton
            v-if="!historyView.journal.sessions.length"
            @click="go('exercises')"
            >{{ t("К упражнениям", "Browse exercises") }}</UiButton
          >
        </template>
      </main>
      <RepeatWorkout
        v-if="replay"
        :session="replay"
        :journal
        :disabled="!!problem || finishing || saving || busy"
        :temporary
        :error="problem ? errorText[problem] : undefined"
        @close="replay = undefined"
        @resume="showWorkout"
        @repeat="copyWorkout"
        @save="saveFromHistory"
      />
      <WorkoutSummary
        v-if="summary"
        :session="summary"
        :woman
        :sessions="journal.sessions"
        :programs="journal.programs"
        @close="closeSummary"
        @note="summary.id && setNote($event, summary.id)"
        @exertion="summary.id && setExertion(summary.id, $event)"
        :storage-error="problem ? errorText[problem] : undefined"
        @reveal="revealRecord"
      />
      <RestBar
        v-if="
          journal.live?.rest &&
          (journal.live.pausedAt === undefined || route.page === 'workout')
        "
        :live="journal.live"
        @control="control"
      />
      <UiNavigation
        :label="t('Разделы', 'Navigation')"
        :items
        :model-value="route.page"
        @update:model-value="go"
      />
      <ExerciseDetail
        v-model:woman="woman"
        :positions
        v-if="route.exercise && !problem && ready"
        :profile-error="!!profileError"
        :gym="workoutGym"
        :changing="busy || finishing"
        :key="route.page"
        @variant="switchVariant"
        :id="route.exercise"
        :page="route.page"
        :journal
        @back="back"
        @favorite="favorite"
        @train="train"
      />
    </template>
  </div>
</template>
