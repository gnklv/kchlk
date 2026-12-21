<script setup lang="ts">
import { computed, nextTick, ref, watch } from "vue";
import { t } from "../preferences";
import type { ExerciseId } from "../exercises/library";
import type { Journal } from "../training/log";
import { groups, gear, emptyFilters, title, subtitle, search } from "./catalog";
import Favorite from "./Favorite.vue";
import ExerciseThumb from "./ExerciseThumb.vue";
import UiIcon from "../ui/UiIcon.vue";
import UiButton from "../ui/UiButton.vue";
import { prioritize } from "./personalization";
import type { TrainingPreferences } from "../profile/profile";
const props = defineProps<{
  journal: Journal;
  woman: boolean;
  preferences?: TrainingPreferences;
}>();
const emit = defineEmits<{
  layout: [mode: Journal["layout"]];
  open: [id: ExerciseId];
  favorite: [id: ExerciseId];
}>();
const starred = defineModel<boolean>("starred", { required: true });
const filters = ref(emptyFilters());
const results = computed(() =>
  prioritize(
    search(
      { ...filters.value, starred: starred.value },
      props.journal.favorites,
    ),
    props.preferences,
  ),
);
const equipmentLabel = computed(() => {
  const key = filters.value.gear;
  return key ? t(gear[key][0], gear[key][1]) : "";
});
const panel = ref<HTMLDialogElement>();
const heading = ref<HTMLElement>();
function reset() {
  filters.value = emptyFilters();
  starred.value = false;
}
// Journal writes also refresh the results array. Only a change of view resets position.
watch(
  [
    () => filters.value.query,
    () => filters.value.group,
    () => filters.value.gear,
    starred,
    () => props.journal.layout,
  ],
  () => heading.value?.parentElement?.scrollTo(0, 0),
);
const cards = ref<HTMLElement>();
const clearStarred = ref<HTMLButtonElement>();
const filterButton = ref<HTMLButtonElement>();
function removeFilter(key: "starred" | "gear") {
  if (key === "starred") starred.value = false;
  else filters.value.gear = null;
  filterButton.value?.focus({ preventScroll: true });
}
async function toggleFavorite(id: ExerciseId, index: number) {
  const removing = starred.value;
  emit("favorite", id);
  if (!removing) return;
  await nextTick();
  const stars = cards.value?.querySelectorAll<HTMLButtonElement>(".star");
  const target = stars?.[index] ?? stars?.[index - 1] ?? clearStarred.value;
  target?.focus({ preventScroll: true });
  target?.scrollIntoView({ block: "nearest" });
}
</script>
<template>
  <div class="row head" ref="heading">
    <h1>{{ t("Упражнения", "Exercises") }}</h1>
    <div
      class="switch"
      role="group"
      :aria-label="t('Вид каталога', 'Catalog layout')"
    >
      <button
        class="plain"
        v-for="mode in ['tiles', 'list'] as const"
        :key="mode"
        :aria-label="
          mode === 'tiles' ? t('Плитки', 'Grid') : t('Список', 'List')
        "
        :aria-pressed="journal.layout === mode"
        @click="$emit('layout', mode)"
      >
        <UiIcon :name="mode === 'tiles' ? 'exercises' : 'list'" />
      </button>
    </div>
  </div>
  <div class="row">
    <label class="row search"
      ><UiIcon name="find" /><input
        type="search"
        v-model="filters.query"
        :placeholder="t('Найти упражнение', 'Find an exercise')"
        :aria-label="t('Найти упражнение', 'Find an exercise')"
    /></label>
    <button
      ref="filterButton"
      class="plain filter"
      aria-haspopup="dialog"
      :class="{ acid: filters.gear }"
      :aria-label="t('Фильтры', 'Filters')"
      @click="panel?.showModal()"
    >
      <UiIcon name="filter" />
    </button>
  </div>
  <div
    class="chips"
    role="group"
    :aria-label="t('Группа мышц', 'Muscle group')"
  >
    <button
      class="pill"
      :aria-pressed="!filters.group"
      @click="filters.group = null"
    >
      {{ t("Все", "All") }}</button><button
      v-for="(pair, key) in groups"
      :key="key"
      class="pill"
      :aria-pressed="filters.group === key"
      @click="filters.group = key"
    >
      {{ t(pair[0], pair[1]) }}
    </button>
  </div>
  <div v-if="filters.gear || starred" class="wrap applied">
    <button
      v-if="starred"
      ref="clearStarred"
      :aria-label="t('Избранное · убрать фильтр', 'Favorites · remove filter')"
      class="pill"
      @click="removeFilter('starred')"
    >
      {{ t("Избранное", "Favorites") }} ×
    </button>
    <button
      v-if="filters.gear"
      class="pill"
      :aria-label="equipmentLabel + t(' · убрать фильтр', ' · remove filter')"
      @click="removeFilter('gear')"
    >
      {{ equipmentLabel }} ×
    </button>
  </div>
  <span class="result-count" role="status"
    >{{ t("Найдено упражнений", "Exercises found") }} ·
    {{ results.length }}</span
  >
  <div ref="cards" :class="journal.layout">
    <div v-for="(id, index) in results" :key="id" class="card">
      <button
        aria-haspopup="dialog"
        class="plain exercise"
        @click="$emit('open', id)"
      >
        <ExerciseThumb :woman :id
          ><span
            class="added acid"
            v-if="journal.draft.some((e) => e.id === id)"
            role="img"
            :aria-label="t('В тренировке', 'In workout')"
            ><UiIcon name="check" /></span
        ></ExerciseThumb>
        <span class="caption"
          >{{ title(id) }}<small>{{ subtitle(id) }}</small></span
        >
      </button>
      <Favorite
        :label="t('Избранное', 'Favorite') + ' · ' + title(id)"
        :active="journal.favorites.includes(id)"
        @click="toggleFavorite(id, index)"
      />
    </div>
  </div>
  <div v-if="!results.length" class="stack">
    <p>{{ t("Упражнений не найдено", "No exercises found") }}</p>
    <UiButton variant="secondary" @click="reset">{{
      t("Сбросить фильтры", "Reset filters")
    }}</UiButton>
  </div>
  <dialog
    class="drawer"
    ref="panel"
    aria-labelledby="filter-title"
    @click.self="panel?.close()"
  >
    <div class="stack filters">
      <div class="row">
        <h2 id="filter-title">{{ t("Фильтры", "Filters") }}</h2>
        <button
          class="plain"
          :aria-label="t('Закрыть', 'Close')"
          @click="panel?.close()"
        >
          <UiIcon name="close" />
        </button>
      </div>
      <b>{{ t("Оборудование", "Equipment") }}</b>
      <div class="wrap">
        <button
          v-for="(pair, key) in gear"
          :key="key"
          class="pill"
          :aria-pressed="filters.gear === key"
          @click="filters.gear = filters.gear === key ? null : key"
        >
          {{ t(pair[0], pair[1]) }}
        </button>
      </div>
      <button class="pill" :aria-pressed="starred" @click="starred = !starred">
        {{ t("Только избранное", "Favorites only") }}
      </button>
      <UiButton @click="panel?.close()"
        >{{ t("Показать", "Show") }} · {{ results.length }}</UiButton
      ><button class="plain" @click="reset">
        {{ t("Сбросить всё", "Reset all") }}
      </button>
    </div>
  </dialog>
</template>
<style scoped>
.result-count {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
}
.pill {
  min-height: var(--touch);
  min-width: var(--touch);
}

.head,
.filters .row {
  justify-content: space-between;
  margin-bottom: 16px;
}
h1 {
  margin: 0;
  font-size: clamp(28px, 9vw, 46px);
}
.switch {
  display: flex;
  background: var(--panel);
  border-radius: 12px;
  padding: 3px;
}
.switch button {
  min-width: var(--touch);
  min-height: var(--touch);
  border-radius: 9px;
}
.switch [aria-pressed="true"] {
  color: var(--on-accent);
  background: var(--accent);
  box-shadow: var(--outline);
}
.search {
  flex: 1;
  min-width: 0;
  background: var(--panel);
  border-radius: 12px;
  padding: 0 12px;
  color: var(--muted);
  height: 46px;
}
input {
  background: none;
  border: none;
  min-width: 0;
  flex: 1;
  font: var(--type-body);
  color: var(--text);
}
input::placeholder {
  color: var(--muted);
}
.filter {
  border: 1px solid var(--border);
  border-radius: 12px;
  height: 46px;
}
.chips {
  display: flex;
  gap: 5px;
  overflow: auto;
  padding: 8px 0;
  scrollbar-width: none;
}
.chips button {
  flex: none;
  scroll-margin-inline: 6px;
}
.chips button:focus-visible {
  outline-offset: -3px;
  outline-color: var(--text);
}
.chips button[aria-pressed="true"]:focus-visible {
  outline-color: var(--on-accent);
}
.applied {
  margin-bottom: 12px;
}
.tiles {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 10px;
  --thumb-height: clamp(120px, 37vw, 205px);
  --thumb-width: 100%;
}
@media (min-width: 640px) {
  .tiles {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 22px 16px;
  }
}
.card {
  position: relative;
}
.exercise {
  width: 100%;
  text-align: left;
  justify-content: start;
  gap: 9px;
  font: bold 16px/1.15 var(--font-body);
  overflow-wrap: anywhere;
}
.exercise:hover {
  background: none;
  color: var(--indicator);
}
.tiles .exercise {
  flex-direction: column;
  align-items: start;
}
.tiles .star {
  position: absolute;
  right: 0;
  top: 0;
  color: var(--muted);
  border-radius: 12px;
}
.tiles .star :deep(svg) {
  width: 17px;
}
.added {
  position: absolute;
  left: 7px;
  bottom: 7px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  width: 21px;
  height: 21px;
}
.added svg {
  width: 15px;
}
.caption {
  padding: 0 2px;
}
small {
  display: block;
  margin-top: 4px;
}
.list .card {
  display: flex;
  align-items: center;
  gap: 4px;
  border-bottom: 1px solid var(--border);
  padding: 10px 0;
}
.filters {
  padding: 20px;
}
</style>
