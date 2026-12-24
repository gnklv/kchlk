<script setup lang="ts">
import type { SchedulePeriod } from "./schedulePeriod";
import RecoveryNotice from "./RecoveryNotice.vue";
import { computed, ref } from "vue";
import { monthGrid, shiftMonth } from "../domain/calendar";
import { isExerciseId } from "../../exercises/library";
import { cycleSchedule } from "../schedule";
import { useToday } from "./useToday";
import type { ProgramState, ProgramCommand } from "../domain/programState";
import type { Session } from "../../training/log";
import { t } from "../../preferences";
import { formatPlanDate } from "./formatPlanDate";
import UiIcon from "../../ui/UiIcon.vue";
import UiButton from "../../ui/UiButton.vue";
import { title } from "../../catalog/catalog";
const props = defineProps<{
  period?: SchedulePeriod;
  state: ProgramState;
  sessions: Session[];
  disabled: boolean;
  initial?: string;
}>();
const emit = defineEmits<{ auto: []; command: [command: ProgramCommand] }>();
const today = useToday();
const days = computed(() =>
  cycleSchedule(props.state, props.sessions).map((d) => ({
    ...d,
    exercises: d.slots
      .map(({ exerciseId }) =>
        isExerciseId(exerciseId) ? title(exerciseId) : exerciseId,
      )
      .join(" · "),
  })),
);
const selected = ref(props.initial);
const current = computed(
  () =>
    days.value.find(
      (d) => d.id === selected.value && d.status === "scheduled",
    ) ??
    days.value.find((d) => d.status === "scheduled" && !d.planned) ??
    days.value.find((d) => d.status === "scheduled"),
);
const month = ref(
  shiftMonth(
    current.value?.planned ??
      (current.value
        ? today.value
        : (days.value.find((d) => d.planned)?.planned ??
          days.value.find((d) => d.actual)?.actual ??
          today.value)),
    0,
  ),
);
const grid = computed(() => monthGrid(month.value));
const names = computed(() =>
  t("Пн Вт Ср Чт Пт Сб Вс", "Mo Tu We Th Fr Sa Su").split(" "),
);
const status = computed(() => ({
  scheduled: t("Без даты", "No date"),
  running: t("В процессе", "In progress"),
  completed: t("Выполнено", "Completed"),
  partial: t("Частично", "Partial"),
  skipped: t("Пропущено", "Skipped"),
  superseded: "",
}));
const cells = computed(() =>
  Array.from({ length: grid.value.count }, (_, index) => {
    const date = month.value.slice(0, 8) + String(index + 1).padStart(2, "0");
    const planned = days.value.filter((d) => d.planned === date);
    const done = days.value.filter((d) => d.actual === date);
    return { date, day: index + 1, planned, done };
  }),
);
function select(id: string, date?: string) {
  selected.value = id;
  if (date) month.value = shiftMonth(date, 0);
}
function move(date: string) {
  const weekdays = props.state.occurrences.find(
    (o) => o.id === current.value?.id,
  )?.plannedDate?.weekdays;
  assign(date, weekdays);
  month.value = shiftMonth(date, 0);
}
function assign(date: string | null, weekdays?: number[]) {
  const day = current.value;
  if (!day || props.disabled || day.planned === date) return;
  selected.value = day.id;
  emit("command", {
    kind: "reschedule",
    occurrenceId: day.id,
    plannedDate: date
      ? {
          date,
          ...(weekdays ? { weekdays: [...weekdays] } : {}),
          zone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
        }
      : null,
  });
}
</script>
<template>
  <div class="calendar">
    <button
      v-if="current && !days.some((d) => d.status === 'running')"
      class="plain auto"
      data-destination="auto"
      :disabled
      @click="emit('auto')"
    >
      <UiIcon name="calendar" />{{
        t("Распределить по дням", "Schedule workouts")
      }}<UiIcon name="right" />
    </button>
    <div class="month">
      <button
        class="round"
        :aria-label="t('Предыдущий месяц', 'Previous month')"
        :disabled="month === '0001-01-01'"
        @click="month = shiftMonth(month, -1)"
      >
        <UiIcon name="back" />
      </button>
      <b aria-live="polite">{{
        formatPlanDate(month, { year: "numeric", month: "long" })
      }}</b>
      <button
        class="round"
        :aria-label="t('Следующий месяц', 'Next month')"
        :disabled="month === '9999-12-01'"
        @click="month = shiftMonth(month, 1)"
      >
        <UiIcon name="right" />
      </button>
    </div>
    <div class="grid">
      <small v-for="name in names" :key="name">{{ name }}</small>
      <button
        type="button"
        v-for="c in cells"
        :key="c.date"
        :data-date="c.date"
        :style="c.day === 1 ? { gridColumnStart: grid.offset + 1 } : {}"
        :aria-label="
          [
            formatPlanDate(c.date, {
              day: 'numeric',
              month: 'long',
              weekday: 'long',
            }),
            ...c.planned.map(
              (d) => t('План, день ', 'Planned day ') + d.number,
            ),
            ...c.done.map((d) => t('Факт, день ', 'Logged day ') + d.number),
          ].join(', ')
        "
        :aria-pressed="current?.planned === c.date"
        :aria-current="today === c.date ? 'date' : undefined"
        :disabled="disabled || !current"
        @click="assign(c.date)"
      >
        {{ c.day
        }}<span
          ><i v-if="c.planned.length" /><i v-if="c.done.length" class="done"
        /></span>
      </button>
    </div>
    <div class="legend">
      <span><i />{{ t("План", "Planned") }}</span
      ><span><i class="done" />{{ t("Факт", "Logged") }}</span>
      <button class="plain" @click="month = shiftMonth(today, 0)">
        {{ t("Текущий месяц", "This month") }}
      </button>
    </div>
    <div class="pick" v-if="current">
      <div aria-live="polite">
        <b
          >{{ t("День", "Day") }} {{ current.number }} ·
          {{
            current.planned
              ? formatPlanDate(current.planned, {
                  day: "numeric",
                  month: "long",
                })
              : status.scheduled
          }}</b
        >
        <small
          v-if="current.planned && period?.outside(current.planned)"
          class="outside"
          >{{
            t(
              "Дата за пределами блока. Срок блока не изменится.",
              "This date falls outside the block. The block dates stay the same.",
            )
          }}</small
        >
        <small>{{
          t(
            "Выбери тренировку в списке и нажми на дату в календаре.",
            "Select a workout below, then tap a calendar date.",
          )
        }}</small>
      </div>
      <UiButton
        v-if="current.planned"
        variant="ghost"
        :disabled
        @click="assign(null)"
        >{{ t("Снять дату", "Clear date") }}</UiButton
      >
    </div>
    <RecoveryNotice
      v-if="current"
      calendar
      :state
      :sessions
      :today
      :id="current.id"
      :disabled
      :dated="!!current.planned"
      @open="emit('auto')"
      @move="move"
    />
    <button
      v-for="d in days"
      :key="d.id"
      class="work"
      type="button"
      :disabled="disabled || d.status !== 'scheduled'"
      :aria-pressed="current?.id === d.id"
      @click="select(d.id, d.planned)"
    >
      <span class="number">{{ d.number }}</span>
      <span class="info"
        ><b
          >{{ t("День", "Day") }} {{ d.number }} ·
          {{
            d.planned
              ? formatPlanDate(d.planned, {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                })
              : status[d.status]
          }}</b
        >
        <small v-if="(d.planned && d.status !== 'scheduled') || d.actual"
          >{{ d.planned ? status[d.status] : "" }}
          {{ d.actual ? formatPlanDate(d.actual) : "" }}</small
        >
        <small
          v-if="
            d.status === 'scheduled' && d.planned && period?.outside(d.planned)
          "
          class="outside"
          >{{ t("Вне дат блока", "Outside block dates") }}</small
        >
        <small class="titles">{{ d.exercises }}</small></span
      >
      <UiIcon v-if="current?.id === d.id" name="check" />
    </button>
  </div>
</template>
<style scoped>
.auto {
  background: var(--panel);
  border-radius: var(--radius);
  width: 100%;
  margin-bottom: 10px;
  padding: 8px 12px;
  gap: 10px;
}
.auto svg:last-child {
  margin-left: auto;
}
.calendar {
  font: var(--type-label);
}
.month,
.legend,
.pick,
.work,
.legend span {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.month b,
.number {
  font: var(--type-action);
}
.grid {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: 3px;
  margin-top: 8px;
  text-align: center;
}
.grid small {
  padding: 6px 0;
}
.grid button,
.work {
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  padding: 0;
}
.grid button {
  height: 44px;
  border-radius: var(--radius);
  display: grid;
  justify-items: center;
  align-content: center;
  gap: 3px;
  font-size: 16px;
}
.grid button[aria-current] {
  box-shadow: inset 0 0 0 1px var(--text);
}
.grid button[aria-pressed="true"],
.work[aria-pressed="true"] .number {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
.grid span {
  display: flex;
  gap: 3px;
  height: 6px;
}
i {
  display: inline-block;
  border-radius: 50%;
  width: 7px;
  height: 7px;
  border: 1.5px solid currentColor;
}
.done {
  background: currentColor;
}
.legend {
  color: var(--muted);
  font-size: 12px;
}
.legend button {
  font-size: 12px;
  min-height: 44px;
}
.pick {
  background: var(--panel);
  padding: 12px;
  border-radius: var(--radius);
  margin-bottom: 8px;
}
.pick button {
  padding: 4px;
  flex: none;
}
small {
  display: block;
  margin-top: 3px;
}
.work {
  width: 100%;
  text-align: left;
  border-top: 1px solid var(--border);
  padding: 10px 0;
  gap: 12px;
}
.work:disabled,
.grid button:disabled {
  opacity: 1;
  cursor: default;
}
.number {
  background: var(--panel);
  border-radius: 9px;
  width: 40px;
  height: 40px;
  display: grid;
  place-items: center;
}
.info {
  flex: 1;
  min-width: 0;
}
.titles {
  text-overflow: ellipsis;
  white-space: nowrap;
  overflow: hidden;
}
.outside {
  color: var(--error);
}
</style>
