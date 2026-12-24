<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { emptyFilters, search, subtitle, title } from "../../catalog/catalog";
import { t } from "../../preferences";
import type { TrainingPreferences } from "../../profile/profile";
import UiButton from "../../ui/UiButton.vue";
import type { DraftDay } from "../weekDraft";
import { toggleExercise, weekOptions } from "../firstWeek";
const props = defineProps<{
  preferences: TrainingPreferences;
  disabled: boolean;
}>();
defineEmits<{ apply: [days: DraftDay[]] }>();
const query = ref("");
const selected = ref<number>();
const days = ref<DraftDay[]>([]);
const list = ref<HTMLElement>();
watch(
  () => [props.preferences.days, ...props.preferences.gear].join("/"),
  () => {
    selected.value = undefined;
    days.value = Array.from({ length: props.preferences.days }, () => ({
      slots: [],
    }));
  },
  { immediate: true },
);
const results = computed(() => {
  const options =
    selected.value === undefined
      ? weekOptions(props.preferences)
      : days.value[selected.value]!.slots.map((s) => s.exerciseId);
  if (!query.value.trim()) return options;
  const matches = new Set(
    search({ ...emptyFilters(), query: query.value }, []),
  );
  return options.filter((id) => matches.has(id));
});
function filterDay(i: number) {
  query.value = "";
  selected.value = selected.value === i ? undefined : i;
  list.value?.scrollTo(0, 0);
}
const count = computed(() =>
  days.value.reduce((n, d) => n + d.slots.length, 0),
);
</script>
<template>
  <div class="builder">
    <p>
      {{
        t(
          "Отметьте дни для каждого упражнения. Порядок нажатий задаёт очерёдность. Подходы и отдых можно изменить в редакторе.",
          "Pick days for each exercise in workout order. Adjust sets and rest in the editor.",
        )
      }}
    </p>
    <div class="totals" aria-live="polite">
      <button
        type="button"
        v-for="(day, index) in days"
        :key="index"
        :aria-pressed="selected === index"
        @click="filterDay(index)"
      >
        <small>{{ t("День", "Day") }} {{ index + 1 }}</small
        ><strong>{{ day.slots.length }}</strong>
      </button>
    </div>
    <button
      type="button"
      class="reset"
      v-if="selected !== undefined"
      @click="filterDay(selected)"
    >
      {{ t("Все упражнения", "All exercises") }} ←
    </button>
    <input
      type="search"
      v-model="query"
      :aria-label="t('Поиск упражнений', 'Search exercises')"
      :placeholder="
        t('Упражнение, мышца, инвентарь', 'Exercise, muscle, equipment')
      "
      @keydown.enter.prevent
      @input="list?.scrollTo(0, 0)"
    />
    <div ref="list" class="choices">
      <div v-for="id in results" :key="id" class="choice">
        <b>{{ title(id) }}</b>
        <small>{{ subtitle(id) }}</small>
        <div class="numbers">
          <button
            type="button"
            v-for="(day, index) in days"
            :key="index"
            :aria-label="title(id) + ' · ' + t('День ', 'Day ') + (index + 1)"
            :aria-pressed="day.slots.some((slot) => slot.exerciseId === id)"
            :disabled="
              disabled ||
              (day.slots.length >= 20 &&
                !day.slots.some((slot) => slot.exerciseId === id))
            "
            @click="toggleExercise(day, id)"
          >
            {{ index + 1 }}
          </button>
        </div>
      </div>
      <p v-if="selected !== undefined && !days[selected]?.slots.length">
        {{
          t(
            "В этот день пока нет упражнений.",
            "No exercises for this day yet.",
          )
        }}
      </p>
      <p v-else-if="!results.length">
        {{ t("По этому запросу упражнений нет.", "No matching exercises.") }}
      </p>
    </div>
    <small v-if="days.some((day) => !day.slots.length)">{{
      t(
        "Пустые дни можно заполнить в редакторе.",
        "Finish empty days in the editor.",
      )
    }}</small>
    <UiButton :disabled icon="list" @click="$emit('apply', days)">{{
      count
        ? t("В редактор", "Open editor")
        : t("Создать пустые дни", "Create empty days")
    }}</UiButton>
  </div>
</template>
<style scoped>
.builder {
  display: grid;
  gap: 10px;
  min-width: 0;
}
p {
  font-size: 14px;
  margin: 0;
}
input,
.choices {
  background: var(--bg);
  color: var(--text);
  border-radius: var(--radius);
  border: 1px solid var(--border);
  padding: 10px;
  min-width: 0;
  width: 100%;
}
input {
  font: var(--type-body);
  height: 44px;
}
.choices {
  max-height: 34dvh;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.choice + .choice {
  border-top: 1px solid var(--border);
  margin-top: 10px;
  padding-top: 10px;
}
.choice small,
.totals strong {
  display: block;
}
.numbers,
.totals {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-top: 6px;
}
button {
  background: var(--panel);
  color: inherit;
  border: 0;
  border-radius: 8px;
  flex: 1;
  min-width: 36px;
  min-height: 44px;
  cursor: pointer;
  font: var(--type-label);
}
button[aria-pressed="true"] {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
button:disabled {
  opacity: 0.5;
}
.totals button {
  display: grid;
  place-items: center;
  border: 1px solid var(--border);
  padding: 4px;
  flex: 1;
  text-align: center;
  min-width: 40px;
}
.totals small {
  font-size: 12px;
}
.totals strong {
  font: var(--type-action);
}
.reset {
  background: none;
  min-height: var(--touch);
  justify-self: start;
  text-decoration: underline;
}
</style>
