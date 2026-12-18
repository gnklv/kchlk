<script setup lang="ts">
import { computed, ref, nextTick } from "vue";
import BrandLogo from "./BrandLogo.vue";
import PreferencesMenu from "./PreferencesMenu.vue";
import { t } from "./preferences";
import UiNavigation from "./ui/UiNavigation.vue";
import UiButton from "./ui/UiButton.vue";
import Catalog from "./catalog/Catalog.vue";
import ExerciseDetail from "./catalog/ExerciseDetail.vue";
import Favorite from "./catalog/Favorite.vue";
import Workout from "./training/Workout.vue";
import HistoryLog from "./training/HistoryLog.vue";
import { useJournal } from "./training/useJournal";
import { indexedJournal } from "./platform/storage/indexedJournal";
import { createId } from "./platform/storage/database";
import { legacyKey } from "./platform/storage/migrateJournal";
import { useNavigation } from "./navigation";
import type { ExerciseId } from "./exercises/domain/movements";
import "./style.css";
const { route, open, back, go } = useNavigation();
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
  append,
  remove,
  update,
  complete,
  retry,
  reload,
  temporary,
  continueInMemory,
} = useJournal(indexedJournal(), createId);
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
    ? t("Не удалось открыть журнал.", "Cannot open journal.")
    : t(
        "Ошибка хранилища. Изменения могут быть не сохранены.",
        "Storage error. Changes may be unsaved.",
      ),
}));
function discard() {
  if (
    confirm(
      t(
        "Отменить несохранённые изменения этой вкладки и загрузить сохранённую версию?",
        "Discard unsaved edits in this tab and load the saved version?",
      ),
    )
  )
    reload();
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
async function finishWorkout() {
  if (await complete()) go("history");
}
const positions = new Map<ExerciseId, { angle: number; cycle: number }>();
const woman = ref(false);
const starred = ref(false);
const workout = ref<HTMLElement>();
const items = computed(
  () =>
    [
      {
        id: "workout",
        icon: "workout",
        label: t("Тренировка", "Workout"),
        count: journal.value.draft.length,
      },
      {
        id: "exercises",
        icon: "exercises",
        label: t("Упражнения", "Exercises"),
      },
      { id: "history", icon: "history", label: t("История", "History") },
    ] as const,
);
async function train(id: ExerciseId) {
  add(id);
  go("workout");
  await nextTick();
  workout.value
    ?.querySelector<HTMLElement>('[data-entry="' + id + '"]')
    ?.scrollIntoView({ block: "start" });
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
      /><PreferencesMenu />
    </header>
    <small v-if="problem" role="alert">
      {{ errorText[problem] }}
      <button v-if="problem === 'conflict'" class="plain" @click="discard">
        {{ t("Загрузить сохранённую версию", "Load saved version") }}
      </button>
      <button v-else class="plain" @click="retry">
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
          "Временный журнал. Записи исчезнут после перезагрузки.",
          "Temporary journal. Entries will be lost on reload.",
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
    <template v-if="!loading">
      <main v-show="route.page === 'exercises'">
        <Catalog
          @layout="layout"
          :journal
          v-model:starred="starred"
          @open="open"
          @favorite="favorite"
        />
      </main>
      <main v-show="route.page === 'workout'" ref="workout">
        <Workout
          :journal
          @open="open"
          @catalog="go('exercises')"
          @finish="finishWorkout"
          @append="append"
          @remove="remove"
          @update="update"
        />
      </main>
      <main v-show="route.page === 'history'">
        <h1>{{ t("История", "History") }}</h1>
        <HistoryLog :sessions="journal.sessions" @open="open" /><UiButton
          v-if="!journal.sessions.length"
          @click="go('exercises')"
          >{{ t("К упражнениям", "Browse exercises") }}</UiButton
        >
      </main>
      <UiNavigation
        :label="t('Разделы', 'Navigation')"
        :items
        :model-value="route.page"
        @update:model-value="go"
      />
      <ExerciseDetail
        v-model:woman="woman"
        :positions
        v-if="route.exercise && !problem"
        :key="route.exercise"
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
