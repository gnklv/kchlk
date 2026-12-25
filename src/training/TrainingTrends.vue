<script setup lang="ts">
import { computed, ref, watch, nextTick } from "vue";
import { t, locale } from "../preferences";
import { title, weightLabel } from "../catalog/catalog";
import { shiftDate } from "../programs/domain/calendar";
import { muscleLabel } from "../programs/presentation/recoveryText";
import { formatPlanDate as date } from "../programs/presentation/formatPlanDate";
import { useToday } from "../programs/presentation/useToday";
import UiIcon from "../ui/UiIcon.vue";
import UiSegments from "../ui/UiSegments.vue";
import { needsStation } from "./results";
import { resultLabel } from "./resultLabel";
import {
  ratingTrend,
  tracks,
  trend,
  metrics,
  type Track,
  type Metric,
} from "./trends";
import RatingTrends from "./RatingTrends.vue";

import type { Journal, Session } from "./log";
const props = defineProps<{ journal: Journal }>();
const emit = defineEmits<{
  reveal: [id: string];
  summary: [session: Session];
}>();
const today = useToday(),
  dialog = ref<HTMLDialogElement>(),
  visible = ref(false);
const mode = ref<"exercise" | "muscle" | "ratings">("exercise"),
  index = ref(0),
  weeks = ref(4),
  offset = ref(0);
const sessions = computed(() => props.journal.sessions);
const programs = computed(() => props.journal.programs);
const catalog = computed(() =>
  tracks({ sessions: sessions.value, programs: programs.value }),
);
const options = computed(() =>
  mode.value === "ratings" ? [] : catalog.value[mode.value],
);
const track = computed(() => options.value[index.value] ?? options.value[0]);
const choices = computed(() => (track.value ? metrics(track.value) : []));
const choice = ref<Metric>();
const metric = computed(() =>
  choice.value && choices.value.includes(choice.value)
    ? choice.value
    : (choices.value[0] ?? "sets"),
);
const labels = computed(() => ({
  sets: t("Рабочие подходы", "Work sets"),
  reps: t("Всего повторов", "Total reps"),
  weight: t("Макс. вес", "Max load"),
  volume: t("Объём", "Volume"),
  estimate: t("Расчётный 1ПМ", "Estimated 1RM"),
  seconds: t("Макс. удержание", "Longest hold"),
  assistance: t("Мин. противовес", "Min assistance"),
}));
const end = computed(() =>
  shiftDate(today.value, -offset.value * weeks.value * 7),
);
const data = computed(() =>
  track.value
    ? trend(track.value, metric.value, end.value, weeks.value)
    : undefined,
);
const ratings = computed(() =>
  mode.value === "ratings"
    ? ratingTrend(sessions.value, end.value, weeks.value)
    : undefined,
);
const period = computed(() => ratings.value ?? data.value);
const focus = ref<number>();
const rows = computed(() => data.value?.current.weeks ?? []);
const peak = computed(() =>
  Math.max(1, ...rows.value.map((r) => r.value ?? 0)),
);
const selected = computed(
  () =>
    rows.value[
      focus.value ??
        rows.value.map((r) => r.value !== undefined).lastIndexOf(true)
    ],
);
const older = computed(
  () =>
    ratings.value?.older ??
    track.value?.samples.some((s) => s.date < (data.value?.start ?? "")),
);
watch(mode, () => {
  index.value = 0;
});
watch([mode, index, weeks], () => (offset.value = 0));
watch([mode, index], () => (choice.value = undefined));
watch(data, () => (focus.value = undefined));
function name(row: Track) {
  return [
    row.exercise ? title(row.exercise) : muscleLabel(row.muscle!),
    row.exercise && needsStation(row.exercise)
      ? (row.gym?.name ?? t("Без зала", "No gym"))
      : "",
    row.station,
    row.side === "left"
      ? t("Левая", "Left")
      : row.side === "right"
        ? t("Правая", "Right")
        : "",
  ]
    .filter(Boolean)
    .join(" · ");
}
function format(n?: number) {
  if (n === undefined) return "—";
  const unit =
    metric.value === "seconds"
      ? t(" с", " s")
      : metric.value === "volume"
        ? t(" кг·повт.", " kg·reps")
        : ["weight", "estimate", "assistance"].includes(metric.value)
          ? t(" кг", " kg")
          : "";
  return (
    n.toLocaleString(locale.value, {
      maximumFractionDigits: metric.value === "estimate" ? 1 : 3,
    }) + unit
  );
}
const delta = computed(() => {
  const current = data.value?.current.value,
    previous = data.value?.previous.value;
  if (current === undefined || previous === undefined) return;
  const change = Number(
    (current - previous).toFixed(metric.value === "estimate" ? 1 : 3),
  );
  return (change > 0 ? "+" : "") + format(change);
});
const range = (a: string, b: string) =>
  date(a) +
  " – " +
  date(b, { day: "numeric", month: "short", year: "numeric" });
async function open() {
  visible.value = true;
  await nextTick();
  dialog.value?.showModal();
  dialog.value?.scrollTo(0, 0);
}
defineExpose({ close: () => dialog.value?.close() });
function show(id: string) {
  dialog.value?.close();
  emit("reveal", id);
}
</script>
<template>
  <button class="plain launcher" aria-haspopup="dialog" @click="open">
    <svg
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="2"
      aria-hidden="true"
    >
      <path d="M4 4v16h16M7 15l5-6 3 3 6-8" /></svg
    >{{ t("Динамика", "Trends") }}<UiIcon name="right" />
  </button>
  <dialog
    class="drawer trends"
    ref="dialog"
    @close="visible = false"
    aria-labelledby="trends-title"
  >
    <div class="stack" v-if="visible">
      <header class="row">
        <h2 id="trends-title">{{ t("Динамика", "Trends") }}</h2>
        <button
          class="round"
          :aria-label="t('Закрыть', 'Close')"
          @click="dialog?.close()"
        >
          <UiIcon name="close" />
        </button>
      </header>
      <UiSegments
        class="modes"
        v-model="mode"
        :label="t('Группировка', 'Group by')"
        :options="[
          { value: 'exercise', label: t('Упражнения', 'Exercises') },
          { value: 'muscle', label: t('Мышцы', 'Muscles') },
          { value: 'ratings', label: t('Оценки', 'Ratings') },
        ]"
      />
      <template v-if="track && data">
        <label class="pick"
          ><select v-model="index" :aria-label="t('Что сравнить', 'Compare')">
            <option v-for="(item, i) in options" :value="i" :key="i">
              {{ name(item) }}
            </option></select
          ><UiIcon name="right"
        /></label>
        <div class="wrap" v-if="choices.length > 1">
          <button
            class="pill"
            v-for="m in choices"
            :key="m"
            :class="{ acid: metric === m }"
            :aria-pressed="metric === m"
            @click="choice = m"
          >
            {{ labels[m] }}
          </button>
        </div>
      </template>
      <template v-if="period">
        <UiSegments
          v-model="weeks"
          :label="t('Период', 'Period')"
          :options="
            [4, 8, 12].map((value) => ({
              value,
              label: value + t(' нед.', ' wk'),
            }))
          "
        />
        <div class="row period">
          <button
            class="round"
            :aria-label="t('Раньше', 'Earlier')"
            :disabled="!older"
            @click="offset++"
          >
            <UiIcon name="back" />
          </button>
          <span>{{ range(period.start, period.end) }}</span>
          <button
            class="round next"
            :aria-label="t('Позже', 'Later')"
            :disabled="!offset"
            @click="offset--"
          >
            <UiIcon name="back" />
          </button>
        </div>
      </template>
      <RatingTrends
        v-if="ratings"
        :data="ratings"
        @summary="emit('summary', $event)"
      />
      <template v-else-if="track && data">
        <section class="plot">
          <small>{{ labels[metric] }}</small>
          <div class="value">
            {{ format(data.current.value) }}
            <small v-if="delta" class="change">{{ delta }}</small>
          </div>
          <small
            >{{ range(data.before, shiftDate(data.start, -1)) }} ·
            <b>{{ format(data.previous.value) }}</b></small
          >
          <div class="bars">
            <button
              v-for="(row, i) in rows"
              :key="row.from"
              :aria-label="
                range(row.from, shiftDate(row.from, 6)) +
                ' · ' +
                format(row.value)
              "
              :aria-pressed="selected === row"
              @click="focus = i"
            >
              <i
                v-if="row.value !== undefined"
                :style="{ height: Math.max(3, (100 * row.value) / peak) + '%' }"
              ></i
              ><span v-else>—</span>
            </button>
          </div>
          <div class="row">
            <small>{{ date(data.start) }}</small><small>{{
              date(data.end)
            }}</small>
          </div>
        </section>
        <small v-if="mode === 'muscle'">{{
          t(
            "Прямые рабочие подходы по правилам карты нагрузки. Двусторонний подход учитывается один раз для каждой стороны.",
            "Direct work sets use the muscle map rules. Bilateral sets count once for each side.",
          )
        }}</small>
        <small v-else-if="metric === 'estimate'">{{
          t(
            "Оценка по Эпли для 2–10 повторов с RIR 0 без отметки боли. Это ориентир, а не целевой вес.",
            "Epley estimate for 2–10 reps with 0 RIR and no pain flag. For reference only.",
          )
        }}</small>
        <small v-else-if="metric === 'volume'"
          >{{ t("Сумма произведений веса на повторы", "Sum of load × reps") }} ·
          {{ weightLabel(track.exercise!) }}</small
        >
        <small v-else-if="choices.length === 2 && choices[0] === 'sets'">{{
          t(
            "Для сравнения веса укажите метку тренажёра при записи.",
            "Label the machine when logging to compare loads.",
          )
        }}</small>
        <small v-else-if="metric === 'weight'">{{
          weightLabel(track.exercise!)
        }}</small>
        <div v-if="selected" class="week">
          <div class="row">
            <strong>{{
              range(selected.from, shiftDate(selected.from, 6))
            }}</strong><b>{{ format(selected.value) }}</b>
          </div>
          <button
            v-for="point in selected.points"
            :key="point.set.setId"
            class="plain source"
            @click="show(point.set.setId)"
          >
            <span
              >{{ title(point.id)
              }}<small
                >{{ date(point.date) }} · {{ resultLabel(point.id, point.set)
                }}{{ point.set.pain ? t(" · Боль", " · Pain") : ""
                }}{{
                  metric === "estimate" ? " ≈ " + format(point.value) : ""
                }}</small
              ></span
            ><UiIcon name="right" />
          </button>
        </div>
        <small v-if="!selected?.points.length">{{
          t(
            "За этот период нет данных для выбранного показателя.",
            "No matching sets for this period.",
          )
        }}</small>
      </template>
      <p v-else>
        {{
          t(
            "Здесь появятся данные рабочих подходов.",
            "Log work sets to see trends.",
          )
        }}
      </p>
    </div>
  </dialog>
</template>
<style scoped>
.launcher {
  display: flex;
  width: 100%;
  background: var(--panel);
  border-radius: var(--radius);
  padding: 10px 14px;
  min-height: 52px;
  margin: -10px 0 18px;
  gap: 10px;
}
.launcher svg:last-child {
  margin-left: auto;
}
.trends {
  max-height: 92dvh;
  padding: 0 var(--gutter) calc(24px + env(safe-area-inset-bottom));
  overflow-wrap: anywhere;
}
.stack {
  grid-template-columns: minmax(0, 1fr);
  gap: 12px;
}
.row {
  justify-content: space-between;
}
header {
  position: sticky;
  top: 0;
  background: var(--bg);
  z-index: 1;
  padding: 12px 0 4px;
}
.modes :deep(button) {
  flex: 1 0 auto;
  padding-inline: 6px;
}
@media (max-width: 360px) {
  .modes :deep(button) {
    font-size: 13px;
    padding-inline: 3px;
  }
}
.pick {
  position: relative;
}
select {
  width: 100%;
  appearance: none;
  background: var(--panel);
  border: 1px solid var(--border);
  border-radius: var(--radius);
  color: inherit;
  font: var(--type-label);
  height: 48px;
  padding: 0 36px 0 12px;
  text-overflow: ellipsis;
  cursor: pointer;
}
.pick svg {
  position: absolute;
  right: 10px;
  top: 12px;
  transform: rotate(90deg);
  pointer-events: none;
}
.period {
  font: var(--type-label);
  font-size: 13px;
  text-align: center;
}
.next {
  transform: rotate(180deg);
}
button:disabled {
  opacity: 0.32;
}
.plot {
  background: var(--panel);
  padding: 14px;
  border-radius: var(--radius);
}
.value {
  font: var(--type-title);
  font-size: 36px;
}
.change {
  display: inline-block;
  vertical-align: middle;
  font: var(--type-label);
  background: var(--accent);
  color: var(--on-accent);
  border-radius: 6px;
  padding: 3px 7px;
  box-shadow: var(--outline);
}
.bars {
  display: flex;
  gap: 3px;
  height: 104px;
  margin: 16px 0 6px;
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
  background: none;
  color: var(--muted);
  border: none;
  padding: 0;
}
.bars i {
  width: 80%;
  max-width: 48px;
  background: var(--text);
  border-radius: 4px 4px 0 0;
}
.bars [aria-pressed="true"] i {
  background: var(--accent);
  box-shadow: var(--outline);
}
.bars [aria-pressed="true"] span {
  color: var(--text);
  font-weight: bold;
  text-decoration: underline;
}
.week .row {
  font: var(--type-label);
  margin: 4px 0 10px;
  flex-wrap: wrap;
}
.source {
  width: 100%;
  text-align: left;
  justify-content: space-between;
  padding: 10px 0;
  border-top: 1px solid var(--border);
}
.source small {
  display: block;
  margin-top: 4px;
}
</style>
