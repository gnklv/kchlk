<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { shiftDate } from "../programs/domain/calendar";
import { formatPlanDate as date } from "../programs/presentation/formatPlanDate";
import { locale, t } from "../preferences";
import UiIcon from "../ui/UiIcon.vue";
import type { Session } from "./log";
import type { ratingTrend } from "./trends";

const props = defineProps<{ data: ReturnType<typeof ratingTrend> }>();
defineEmits<{ summary: [session: Session] }>();
const scales = computed(
  () =>
    [
      {
        key: "readiness",
        title: t("Самочувствие", "Readiness"),
        max: 5,
      },
      { key: "exertion", title: t("Нагрузка", "Workout effort"), max: 10 },
    ] as const,
);
const focus = ref<number>();
watch(
  () => props.data.start,
  () => (focus.value = undefined),
);
const index = computed(() => {
  const rows = props.data.weeks;
  const last = rows.map((w) => w.total > 0).lastIndexOf(true);
  return focus.value ?? last;
});
const selected = computed(() => props.data.weeks[index.value]);
function score(value?: number) {
  return value === undefined
    ? "—"
    : value.toLocaleString(locale.value, { maximumFractionDigits: 1 });
}
function span(from: string) {
  return date(from) + " – " + date(shiftDate(from, 6));
}
</script>
<template>
  <div class="ratings-trend">
    <section v-for="scale in scales" :key="scale.key" class="plot">
      <div class="row">
        <strong>{{ scale.title }}</strong>
        <span class="value"
          >{{ score(data.current[scale.key].mean)
          }}<small> / {{ scale.max }}</small></span
        >
      </div>
      <div class="row counts">
        <small
          >{{ t("Ответы", "Rated") }} · {{ data.current[scale.key].count }} /
          {{ data.current.total }}</small
        >
        <small
          >{{ t("Ранее", "Previous") }} ·
          {{ score(data.previous[scale.key].mean) }}</small
        >
      </div>
      <div class="bars" role="group" :aria-label="scale.title">
        <button
          v-for="(week, i) in data.weeks"
          :key="week.from"
          type="button"
          :aria-label="
            span(week.from) +
            ' · ' +
            score(week[scale.key].mean) +
            ' / ' +
            scale.max
          "
          :aria-pressed="week === selected"
          @click="focus = i"
        >
          <i
            v-if="week[scale.key].mean !== undefined"
            :style="{
              height: (100 * (week[scale.key].mean ?? 0)) / scale.max + '%',
            }"
          ></i>
          <span v-else>—</span>
        </button>
      </div>
    </section>
    <div class="row dates">
      <small>{{ date(data.start) }}</small><small>{{ date(data.end) }}</small>
    </div>
    <small
      >{{
        t(
          "Столбцы — средние за неделю. Пропуски не учитываются.",
          "Bars show weekly averages. Missing ratings are excluded.",
        )
      }}
      {{ t("Ранее", "Previous") }} · {{ date(data.before) }} –
      {{ date(shiftDate(data.start, -1)) }}</small
    >
    <div v-if="selected" class="week">
      <div class="row selected">
        <button
          class="round"
          :aria-label="t('Предыдущая неделя', 'Previous week')"
          :disabled="index === 0"
          @click="focus = index - 1"
        >
          <UiIcon name="back" />
        </button>
        <div aria-live="polite">
          <strong>{{ span(selected.from) }}</strong
          ><small
            >{{ t("До", "Before") }} {{ score(selected.readiness.mean) }}/5 ·
            {{ t("После", "After") }}
            {{ score(selected.exertion.mean) }}/10</small
          >
        </div>
        <button
          class="round"
          :aria-label="t('Следующая неделя', 'Next week')"
          :disabled="index === data.weeks.length - 1"
          @click="focus = index + 1"
        >
          <UiIcon name="right" />
        </button>
      </div>
      <button
        v-for="session in selected.sessions"
        :key="session.id ?? session.finishedAt"
        type="button"
        class="plain source"
        :disabled="!session.id"
        @click="$emit('summary', session)"
      >
        <span
          >{{
            new Date(session.finishedAt).toLocaleString(locale, {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })
          }}
          · {{ session.program?.name ?? t("Свободная", "Free workout") }}
          <small
            >{{ t("До", "Before") }} {{ score(session.readiness) }}/5 ·
            {{ t("После", "After") }} {{ score(session.exertion) }}/10</small
          > </span
        ><UiIcon name="right" />
      </button>
    </div>
    <small v-if="!selected?.total">{{
      t("За эти дни нет тренировок.", "No workouts in these dates.")
    }}</small>
    <small v-else-if="!selected.exertion.count && !selected.readiness.count">{{
      t(
        "Оценок нет. Откройте итоги тренировки, чтобы указать нагрузку.",
        "No ratings yet. Open a workout summary to add effort.",
      )
    }}</small>
  </div>
</template>
<style scoped>
.ratings-trend {
  display: grid;
  gap: 10px;
  grid-template-columns: minmax(0, 1fr);
  font: var(--type-label);
}
.plot {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 10px 12px 12px;
}
.row {
  justify-content: space-between;
}
.value {
  font: var(--type-title);
  font-size: 28px;
  white-space: nowrap;
}
.value small {
  font: var(--type-label);
}
.counts {
  margin: 3px 0 10px;
  flex-wrap: wrap;
  gap: 4px;
}
.bars {
  display: flex;
  height: 64px;
  background: linear-gradient(var(--border), var(--border)) center / 100% 1px
    no-repeat;
  border-block: 1px solid var(--border);
}
.bars button {
  cursor: pointer;
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: end;
  justify-content: center;
  padding: 0;
  border: none;
  background: none;
  color: var(--muted);
}
.bars i {
  width: 70%;
  max-width: 40px;
  border-radius: 4px 4px 0 0;
  background: var(--text);
}
.bars [aria-pressed="true"] i {
  background: var(--accent);
  box-shadow: var(--outline);
}
.bars [aria-pressed="true"] span {
  color: var(--text);
  text-decoration: underline;
  font-weight: bold;
}
.dates {
  padding: 0 12px;
  margin-top: -6px;
}
.selected {
  text-align: center;
}
.selected small {
  display: block;
  margin-top: 4px;
}
.selected button:disabled {
  opacity: 0.35;
}
.week .row {
  margin: 6px 0 10px;
}
.source {
  width: 100%;
  padding: 10px 0;
  text-align: left;
  justify-content: space-between;
  border-top: 1px solid var(--border);
}
.source small {
  display: block;
  margin-top: 4px;
}
.source svg {
  flex: none;
}
</style>
