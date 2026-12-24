<script setup lang="ts">
import BlockStatus from "./BlockStatus.vue";
import RecoveryNotice from "./RecoveryNotice.vue";
import { computed } from "vue";
import type { Session } from "../../training/log";
import type { ProgramState } from "../domain/programState";
import { calendarWeek, cycleSchedule, nextWorkout } from "../schedule";
import { useToday } from "./useToday";
import { formatPlanDate } from "./formatPlanDate";
import { t } from "../../preferences";
import { title } from "../../catalog/catalog";
import ExerciseThumb from "../../catalog/ExerciseThumb.vue";
import UiButton from "../../ui/UiButton.vue";
import UiIcon from "../../ui/UiIcon.vue";

const props = defineProps<{
  state: ProgramState;
  sessions: Session[];
  woman: boolean;
  canSchedule: boolean;
  disabled: boolean;
}>();
const emit = defineEmits<{
  calendar: [id?: string];
  auto: [];
  start: [id: string];
  report: [];
  nextCycle: [];
}>();
const today = useToday();
const active = computed(() => props.state.versions.at(-1));
const days = computed(() => cycleSchedule(props.state, props.sessions));
const next = computed(() => nextWorkout(days.value, today.value));
const week = computed(() =>
  calendarWeek(today.value).map((date) => ({
    date,
    planned: days.value.filter((d) => d.planned === date),
    actual: days.value.filter((d) => d.actual === date),
  })),
);
const early = computed(
  () => !!next.value?.planned && next.value.planned > today.value,
);
const when = computed(() => {
  const date = next.value?.planned;
  if (!date) return t("Без даты", "No date");
  if (date === today.value) return t("Сегодня", "Today");
  return (
    (date < today.value ? t("По плану · ", "Planned · ") : "") +
    formatPlanDate(date, { day: "numeric", month: "short", weekday: "short" })
  );
});
</script>
<template>
  <div class="home stack">
    <BlockStatus v-if="active?.block" :block="active.block" :today />
    <strong v-if="active?.deload">{{
      t("Разгрузочный цикл", "Deload cycle")
    }}</strong>
    <button
      class="week"
      type="button"
      aria-haspopup="dialog"
      :disabled
      @click="emit('calendar', next?.id)"
    >
      <span class="row"
        ><b
          >{{ formatPlanDate(week[0]!.date) }} –
          {{ formatPlanDate(week[6]!.date) }}</b
        ><span class="link"
          >{{ t("Календарь", "Calendar") }}<UiIcon name="calendar" /></span
      ></span>
      <span class="strip">
        <span
          v-for="cell in week"
          :key="cell.date"
          :aria-current="cell.date === today ? 'date' : undefined"
          class="day"
        >
          {{ formatPlanDate(cell.date, { weekday: "short" }) }}
          <strong>{{ Number(cell.date.slice(-2)) }}</strong>
          <span class="marks"
            ><i
              v-if="cell.planned.length"
              :aria-label="t('План', 'Planned')"
              role="img" /><i
              v-if="cell.actual.length"
              class="done"
              :aria-label="t('Факт', 'Logged')"
              role="img"
          /></span>
        </span>
      </span>
    </button>
    <UiButton
      v-if="canSchedule"
      variant="ghost"
      icon="calendar"
      :disabled
      aria-haspopup="dialog"
      @click="emit('auto')"
      >{{ t("Распределить по дням", "Schedule workouts") }}</UiButton
    >
    <section v-if="next" class="upcoming">
      <div class="row">
        <b>{{ t("Ближайшая", "Up next") }}</b><button
          class="plain"
          :disabled
          @click="emit('calendar', next.id)"
        >
          {{ when }}<UiIcon name="right" />
        </button>
      </div>
      <div class="preview">
        <div>
          <h2>{{ t("День", "Day") }} {{ next.number }}</h2>
          <small
            >{{ t("Упражнения", "Exercises") }} · {{ next.slots.length }} &nbsp;
            ≈ {{ next.minutes }} {{ t("мин", "min") }}</small
          >
          <p>
            {{
              next.slots
                .slice(0, 3)
                .map((s) => title(s.exerciseId))
                .join(" · ")
            }}<b v-if="next.slots.length > 3"> +{{ next.slots.length - 3 }}</b>
          </p>
        </div>
        <ExerciseThumb
          v-if="next.slots[0]"
          :id="next.slots[0].exerciseId"
          :woman
        />
      </div>
      <RecoveryNotice
        :state
        :sessions
        :today
        :id="next.id"
        :disabled
        :dated="!!next.planned"
        @open="emit('calendar', next.id)"
      />
      <UiButton
        :disabled
        icon="play"
        :aria-haspopup="early ? 'dialog' : undefined"
        @click="emit('start', next.id)"
        >{{
          early
            ? t("Начать досрочно", "Start early")
            : t("Начать тренировку", "Start workout")
        }}</UiButton
      >
    </section>
    <section v-else class="upcoming stack">
      <h2>{{ t("Цикл завершён", "Cycle complete") }}</h2>
      <UiButton :disabled icon="list" @click="emit('nextCycle')">{{
        t("Следующий цикл", "Next cycle")
      }}</UiButton>
      <UiButton
        variant="secondary"
        :disabled
        icon="history"
        @click="emit('report')"
        >{{ t("Итоги цикла", "Cycle results") }}</UiButton
      >
    </section>
  </div>
</template>
<style scoped>
.home {
  margin-bottom: 14px;
}
.week {
  cursor: pointer;
  display: grid;
  gap: 10px;
  background: none;
  border: none;
  padding: 0;
  color: inherit;
  font: var(--type-label);
}
.row {
  justify-content: space-between;
  font: var(--type-label);
}
.link {
  display: flex;
  gap: 7px;
  align-items: center;
}
.strip {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 4px;
}
.day {
  display: grid;
  justify-items: center;
  gap: 3px;
  background: var(--panel);
  border-radius: var(--radius);
  padding: 7px 0;
  font-size: 12px;
  text-transform: uppercase;
  color: var(--muted);
}
.day strong {
  font: var(--type-action);
  color: var(--text);
}
.day[aria-current] {
  background: var(--accent);
  box-shadow: var(--outline);
  color: var(--on-accent);
}
.day[aria-current] strong {
  color: inherit;
}
.marks {
  display: flex;
  gap: 3px;
  height: 7px;
}
i {
  height: 7px;
  width: 7px;
  border-radius: 50%;
  border: 1.5px solid currentColor;
}
.done {
  background: currentColor;
}
.upcoming {
  padding: 4px 16px 16px;
  background: var(--panel);
  border-radius: var(--radius);
}
.upcoming.stack {
  padding-top: 18px;
}
.upcoming > .row {
  border-bottom: 1px solid var(--border);
}
.upcoming > .row > b {
  color: var(--muted);
}
.preview {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 6px;
  margin: 14px 0;
  --thumb-width: clamp(100px, 30vw, 155px);
  --thumb-height: var(--thumb-width);
}
.preview p {
  font: var(--type-label);
  margin-top: 8px;
}
.upcoming > button {
  width: 100%;
}
@media (max-width: 360px) {
  .upcoming {
    padding-inline: 10px;
  }
  .preview {
    --thumb-width: 88px;
  }
  .upcoming > button {
    font-size: 20px;
  }
}
</style>
