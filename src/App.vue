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
import { addExercise } from "./training/log";
import { useNavigation } from "./navigation";
import type { ExerciseId } from "./exercises/domain/movements";
import "./style.css";
const { route, open, back, go } = useNavigation();
const { journal, unavailable } = useJournal();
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
        count: journal.draft.length,
      },
      {
        id: "exercises",
        icon: "exercises",
        label: t("Упражнения", "Exercises"),
      },
      { id: "history", icon: "history", label: t("История", "History") },
    ] as const,
);
function favorite(id: ExerciseId) {
  const i = journal.favorites.indexOf(id);
  if (i < 0) journal.favorites.push(id);
  else journal.favorites.splice(i, 1);
}
async function train(id: ExerciseId) {
  addExercise(journal, id);
  go("workout");
  await nextTick();
  workout.value
    ?.querySelector<HTMLElement>('[data-entry="' + id + '"]')
    ?.scrollIntoView({ block: "start" });
}
</script>
<template>
  <div class="shell">
    <header class="row">
      <BrandLogo /><Favorite
        v-if="route.page === 'exercises'"
        class="round"
        :active="starred"
        :label="t('Избранное', 'Favorites')"
        @click="starred = !starred"
      /><PreferencesMenu />
    </header>
    <small v-if="unavailable" role="alert">{{
      t(
        "Сохранение недоступно. Данные останутся только до перезагрузки.",
        "Storage unavailable. Changes will be lost on reload.",
      )
    }}</small>
    <main v-show="route.page === 'exercises'">
      <Catalog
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
        @finished="go('history')"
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
      v-if="route.exercise"
      :key="route.exercise"
      :id="route.exercise"
      :page="route.page"
      :journal
      @back="back"
      @favorite="favorite"
      @train="train"
    />
  </div>
</template>
