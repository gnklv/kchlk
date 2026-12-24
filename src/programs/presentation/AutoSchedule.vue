<script setup lang="ts">
import type { SchedulePeriod } from "./schedulePeriod";
import { computed, ref, watch } from "vue";
import { t } from "../../preferences";
import type { Session } from "../../training/log";
import { muscleLabel, recoveryRule, workloadText } from "./recoveryText";
import type { SuggestedDate } from "../domain/autoSchedule";
import { title } from "../../catalog/catalog";
import UiButton from "../../ui/UiButton.vue";
import type { ProgramCommand, ProgramState } from "../domain/programState";
import { changesSchedule, suggestDates } from "../domain/autoSchedule";
import { useToday } from "./useToday";
import { formatPlanDate } from "./formatPlanDate";

const props = defineProps<{
  period?: SchedulePeriod;
  state: ProgramState;
  sessions: Session[];
  disabled: boolean;
}>();
const emit = defineEmits<{
  command: [command: ProgramCommand];
  saved: [id: string];
}>();
const today = useToday();
const weekdays = ref<number[]>([
  ...(props.state.occurrences.find(
    (o) => o.status === "scheduled" && o.plannedDate?.weekdays,
  )?.plannedDate?.weekdays ?? []),
]);
const nextWeek = ref(false);
const replaceDates = ref(false);
const options = computed(() => ({
  weekdays: weekdays.value,
  nextWeek: nextWeek.value,
  replaceDates: replaceDates.value,
}));
const pending = computed(() =>
  props.state.occurrences.filter((o) => o.status === "scheduled"),
);
const fixed = computed(() => pending.value.filter((o) => o.plannedDate));
const preview = computed(() =>
  suggestDates(props.state, props.sessions, today.value, options.value),
);
const changed = computed(() =>
  preview.value.find((d) => changesSchedule(props.state, d, weekdays.value)),
);
const names = computed(() =>
  t("Пн Вт Ср Чт Пт Сб Вс", "Mo Tu We Th Fr Sa Su").split(" "),
);
function toggle(i: number) {
  weekdays.value = weekdays.value.includes(i)
    ? weekdays.value.filter((d) => d !== i)
    : [...weekdays.value, i];
}
function exercises(number: number) {
  return props.state.versions
    .at(-1)!
    .days[number - 1]!.slots.map((s) => title(s.exerciseId))
    .join(" · ");
}
function standardRest(day: SuggestedDate) {
  return day.rest
    .filter((m) => !day.extended.some((e) => e.muscle === m))
    .map(muscleLabel)
    .join(", ");
}
function reasons(day: SuggestedDate) {
  const groups = new Map<string, string[]>();
  for (const load of day.extended) {
    const label = formatPlanDate(load.date) + " · " + workloadText(load);
    const names = groups.get(label) ?? [];
    names.push(muscleLabel(load.muscle));
    groups.set(label, names);
  }
  return [...groups].map(([label, names]) => ({
    label,
    muscles: names.join(", "),
  }));
}
const submitted = ref<{
  id: string;
  dates: SuggestedDate[];
  weekdays: number[];
}>();
const failed = ref(false);

function apply() {
  if (props.disabled || !changed.value) return;
  failed.value = false;
  submitted.value = {
    id: changed.value.id,
    dates: preview.value,
    weekdays: [...weekdays.value],
  };
  emit("command", {
    kind: "autoSchedule",
    options: options.value,
    preview: preview.value,
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
  });
}
watch([() => props.state, () => props.disabled], ([state, disabled]) => {
  const pending = submitted.value;
  if (!pending) return;
  const saved = pending.dates.every(({ id, date }) => {
    const scheduled = state.occurrences.find(
      (o) => o.id === id && o.status === "scheduled",
    )?.plannedDate;
    return (
      scheduled?.date === date &&
      scheduled.weekdays?.length === pending.weekdays.length &&
      pending.weekdays.every((n) => scheduled.weekdays?.includes(n))
    );
  });
  if (saved) {
    submitted.value = undefined;
    emit("saved", pending.id);
  } else if (!disabled) {
    submitted.value = undefined;
    failed.value = true;
  }
});
</script>
<template>
  <div class="stack auto">
    <b>{{ t("В какие дни удобно тренироваться?", "When can you train?") }}</b>
    <div class="weekdays">
      <button
        v-for="(name, i) in names"
        :key="name"
        class="pill"
        :aria-pressed="weekdays.includes(i)"
        @click="toggle(i)"
      >
        {{ name }}
      </button>
    </div>
    <div class="wrap">
      <button class="pill" :aria-pressed="!nextWeek" @click="nextWeek = false">
        {{ t("С сегодняшнего дня", "From today") }}
      </button>
      <button class="pill" :aria-pressed="nextWeek" @click="nextWeek = true">
        {{ t("Со следующей недели", "From next week") }}
      </button>
    </div>
    <label v-if="fixed.length"
      ><input type="checkbox" v-model="replaceDates" />{{
        t(
          "Разрешить перенос занятий с датами",
          "Allow changes to existing dates",
        )
      }}
      ({{ fixed.length }})</label
    >
    <small>{{ recoveryRule() }}</small>
    <div aria-live="polite">
      <p v-if="!replaceDates && fixed.length === pending.length">
        {{
          t(
            "У всех занятий уже есть даты. Разреши перенос, чтобы изменить расписание.",
            "All workouts have dates. Allow moves to change your schedule.",
          )
        }}
      </p>
      <p v-else-if="!weekdays.length">
        {{
          t(
            "Выбери хотя бы один день для расчёта.",
            "Select at least one weekday to preview dates.",
          )
        }}
      </p>
      <p v-else-if="!preview.length">
        {{
          t(
            "До назначенной тренировки не хватает свободных дней. Выбери другие дни или разреши перенос.",
            "There is not enough room before a fixed workout. Pick other weekdays or allow moves.",
          )
        }}
      </p>
      <template v-else>
        <div class="row slot" v-for="d in preview" :key="d.id">
          <div>
            <b>{{ t("День ", "Day ") }}{{ d.number }}</b>
            <small>{{ exercises(d.number) }}</small>
            <small v-if="period?.outside(d.date)" class="outside">{{
              t("Вне дат блока", "Outside block dates")
            }}</small>
            <small class="rest" v-if="standardRest(d)"
              >{{ t("Пауза для восстановления", "Rest day for recovery") }} ·
              {{ standardRest(d) }}</small
            >
            <small
              v-for="reason in reasons(d)"
              :key="reason.label"
              class="extra"
              ><b>{{ t("+1 день", "+1 day") }}</b> {{ reason.muscles }}<br />{{
                reason.label
              }}</small
            >
          </div>
          <div class="date">
            <small v-if="d.previous && d.previous !== d.date"
              ><s>{{ formatPlanDate(d.previous) }}</s></small
            >
            <b>{{
              formatPlanDate(d.date, {
                weekday: "short",
                day: "numeric",
                month: "short",
              })
            }}</b>
          </div>
        </div>
        <p v-if="!changed">
          {{
            t(
              "Эти даты уже стоят в плане.",
              "These dates are already scheduled.",
            )
          }}
        </p>
      </template>
    </div>
    <small v-if="failed" role="alert">{{
      t(
        "Расписание не сохранено. Проверь даты и попробуй ещё раз.",
        "Schedule not saved. Check the dates and try again.",
      )
    }}</small>
    <UiButton
      v-if="changed"
      :disabled
      :busy="!!submitted && disabled"
      icon="check"
      @click="apply"
      >{{
        submitted && disabled
          ? t("Сохраняем…", "Saving…")
          : t("Применить", "Apply schedule")
      }}</UiButton
    >
  </div>
</template>
<style scoped>
.auto {
  container-type: inline-size;
  font: var(--type-label);
  padding-top: 4px;
}
.pill[aria-pressed="true"] {
  background: var(--accent);
  color: var(--on-accent);
}
.weekdays {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 2px;
}
@container (width < 320px) or (width < 14em) {
  .weekdays {
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
  }
}
.weekdays button {
  min-height: 44px;
  padding: 0;
  border-radius: var(--radius);
  font: var(--type-label);
}
.wrap {
  gap: 6px;
}
.wrap button {
  padding-inline: 9px;
}
label {
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
}
input {
  width: 20px;
  height: 20px;
  accent-color: var(--text);
}
.slot {
  align-items: start;
  justify-content: space-between;
  padding-block: 12px;
  border-top: 1px solid var(--border);
}
.slot small {
  display: block;
  margin-top: 4px;
}
.date {
  max-width: 45%;
  flex: none;
  text-align: right;
}
.extra b {
  color: var(--on-accent);
  background: var(--accent);
  box-shadow: var(--outline);
  padding: 2px 5px;
  border-radius: 5px;
  display: inline-block;
  margin: 3px 0;
}
.rest {
  color: var(--text);
  font-weight: 600;
}
.outside {
  color: var(--error);
}
</style>
