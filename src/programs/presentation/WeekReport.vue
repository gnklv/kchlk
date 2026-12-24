<script setup lang="ts">
import { formatPlanDate } from "./formatPlanDate";
import { computed, ref } from "vue";
import type { ProgramState } from "../domain/programState";
import type { Session } from "../../training/log";
import { title } from "../../catalog/catalog";
import { clock } from "../../training/live";
import { completionDate } from "../domain/calendar";
import { t } from "../../preferences";
import { programCycles, weekReport } from "../weekReport";
import ReportCredits from "./ReportCredits.vue";
import SessionReport from "./SessionReport.vue";
import UiIcon from "../../ui/UiIcon.vue";

const props = defineProps<{ state: ProgramState; sessions: Session[] }>();
const cycles = computed(() => programCycles(props.state));
const key = ref<string>();
const index = computed(() =>
  Math.max(
    0,
    cycles.value.findIndex((c) => c.key === key.value),
  ),
);
const cycle = computed(() => cycles.value[index.value]);
const week = computed(
  () => cycle.value && weekReport(cycle.value, props.state, props.sessions),
);
const status = computed(() => ({
  scheduled: t("В плане", "Scheduled"),
  running: t("В процессе", "In progress"),
  skipped: t("Пропущено", "Skipped"),
  completed: t("Выполнено", "Complete"),
  partial: t("Частично", "Partial"),
  superseded: t("Заменено", "Superseded"),
}));
</script>
<template>
  <div class="weekly" v-if="cycle && week">
    <div class="switch">
      <button
        type="button"
        class="round"
        :disabled="index === cycles.length - 1"
        :aria-label="t('Предыдущий цикл', 'Previous cycle')"
        @click="key = cycles[index + 1]?.key"
      >
        <UiIcon name="back" />
      </button>
      <div aria-live="polite">
        <b>{{ cycle.name }}</b><small
          >{{ t("Цикл", "Cycle") }} {{ cycle.number }}</small
        >
      </div>
      <button
        type="button"
        class="round"
        :disabled="!index"
        :aria-label="t('Следующий цикл', 'Next cycle')"
        @click="key = cycles[index - 1]?.key"
      >
        <UiIcon name="right" />
      </button>
    </div>
    <div class="hero">
      <div class="line">
        <b>{{ t("Подходы по плану", "Planned sets done") }}</b><strong
          >{{ week.completed }} / {{ week.planned }}</strong
        >
      </div>
      <div class="meter" aria-hidden="true">
        <i
          v-for="d in week.days"
          :key="d.id"
          :style="{ flex: d.report.planned }"
          ><span
            :style="{
              width: (100 * d.report.completed) / d.report.planned + '%',
            }"
        /></i>
      </div>
      <div>
        {{ t("Записано тренировок", "Workouts logged") }} ·
        {{ week.finished }} / {{ week.days.length }}
        <template v-if="week.skipped">
          · {{ t("Пропущено", "Skipped") }} {{ week.skipped }}</template
        >
      </div>
    </div>
    <small v-if="week.missingResults" role="alert">{{
      t(
        "Есть дни без результатов в истории. Итоги неполные.",
        "Some results are missing. Totals are incomplete.",
      )
    }}</small>
    <dl>
      <div>
        <dt>{{ t("Факт без пауз", "Time excluding pauses") }}</dt>
        <dd>
          {{ week.finished > week.missingTimes ? clock(week.seconds) : "—" }}
        </dd>
      </div>
      <div>
        <dt>{{ t("План на цикл", "Cycle estimate") }}</dt>
        <dd>≈ {{ week.minutes }} {{ t("мин", "min") }}</dd>
      </div>
      <div v-if="week.targeted">
        <dt>{{ t("В целевом диапазоне", "On target") }}</dt>
        <dd>{{ week.inRange }} / {{ week.targeted }}</dd>
      </div>
      <div v-if="week.extras">
        <dt>{{ t("Сверх плана", "Extra sets") }}</dt>
        <dd>+{{ week.extras }}</dd>
      </div>
      <div v-if="week.replaced">
        <dt>{{ t("Подходы с заменой", "Substituted sets") }}</dt>
        <dd>{{ week.replaced }}</dd>
      </div>
    </dl>
    <small v-if="week.missingTimes">{{
      t(
        "Время учтено только для тренировок с таймером.",
        "Time includes only timed sessions.",
      )
    }}</small>
    <ReportCredits
      :key="cycle.key"
      :credits="week.credits"
      :exclusions="!!(week.replaced || week.extras)"
    />
    <h3>{{ t("По дням", "By day") }}</h3>
    <details v-for="d in week.days" :key="d.id" class="day">
      <summary>
        <span class="line">
          <span
            >{{ t("День", "Day") }} {{ d.number }} ·
            {{ d.missing ? t("Нет данных", "No data") : status[d.status] }}
            <small
              >{{ t("Версия", "Version") }} {{ d.version
              }}<template v-if="d.plannedDate">
                · {{ t("План", "Plan") }}
                {{ formatPlanDate(d.plannedDate.date) }}</template
              ><template v-if="d.finishedAt !== undefined">
                · {{ t("Факт", "Actual") }}
                {{
                  formatPlanDate(
                    completionDate(d.finishedAt, d.plannedDate?.zone),
                  )
                }}</template
              ></small
            ></span
          >
          <b
            >{{
              d.missing || d.status === "scheduled" || d.status === "running"
                ? "—"
                : d.report.completed
            }}
            / {{ d.report.planned }}</b
          >
          <UiIcon name="right" />
        </span>
      </summary>
      <small
        >{{ t("План", "Plan") }} ≈ {{ d.estimate }} {{ t("мин", "min")
        }}<template v-if="d.duration !== undefined">
          · {{ t("Факт", "Actual") }} {{ clock(d.duration) }}</template
        ></small
      >
      <SessionReport
        v-if="d.finishedAt !== undefined"
        :report="d.report"
        compact
      />
      <template v-else
        ><div
          class="planned"
          v-for="row in d.report.rows"
          :key="row.slot.slotId"
        >
          <span>{{ title(row.slot.exerciseId) }}</span><b
            >× {{ row.planned }}</b
          >
        </div></template
      >
    </details>
    <small class="note">{{
      t(
        "Цикл включает все дни программы и может занимать несколько календарных недель. Факт включает сохранённые тренировки, в том числе частичные. Попадания в диапазон считаем только для выполненных подходов с целью по повторам или времени.",
        "A cycle includes all program days and may span several calendar weeks. Actuals include saved partial sessions. On-target counts cover completed sets with a rep or time target.",
      )
    }}</small>
  </div>
</template>
<style scoped>
.weekly {
  font: var(--type-label);
}
.switch,
.line,
.planned {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}
.switch {
  text-align: center;
  margin-bottom: 12px;
}
.switch b,
h3,
.day .line > b,
dd {
  font: var(--type-action);
}
.switch button {
  flex: none;
}
button:disabled {
  opacity: 0.35;
  cursor: default;
}
small {
  display: block;
  margin: 4px 0;
}
.hero {
  background: var(--accent);
  color: var(--on-accent);
  padding: 12px 15px;
  border-radius: var(--radius);
  box-shadow: var(--outline);
}
.hero .line {
  flex-wrap: wrap;
}
.hero strong {
  font: var(--type-title);
  font-size: clamp(30px, 8vw, 40px);
  white-space: nowrap;
}
.meter {
  display: flex;
  gap: 4px;
  transform: skewX(-18deg);
  margin: 9px 1px 12px;
}
i {
  background: #11141333;
  height: 9px;
}
i span {
  display: block;
  background: currentColor;
  height: 100%;
}
dl {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin: 16px 0;
}
dd {
  margin: 3px 0 0;
  font-size: 27px;
}
dt {
  color: var(--muted);
  font-size: 13px;
}
h3 {
  margin: 16px 0 6px;
}
.day {
  border-block-start: 1px solid var(--border);
}
summary {
  cursor: pointer;
  list-style: none;
  padding: 10px 0;
}
summary::-webkit-details-marker {
  display: none;
}
.day .line > b,
.planned b {
  white-space: nowrap;
  margin-left: auto;
}
.line svg {
  flex: none;
  width: 18px;
}
details[open] svg {
  transform: rotate(90deg);
}
.planned {
  padding: 9px 0;
}
.note {
  margin-top: 12px;
}
</style>
