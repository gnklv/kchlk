<script setup lang="ts">
import ExerciseNotes from "../profile/ExerciseNotes.vue";
import type { GymRef } from "../profile/gyms";
import { useToday } from "../programs/presentation/useToday";
import { ceilingLabel, progressionLabels } from "./progressionLabels";
import { isWorkSet, needsStation, validWeight } from "./results";
import { computed, ref } from "vue";
import { progressView, type AdviceCommand } from "./progress";
import {
  assisted,
  repsOnly,
  timed,
  requiresSide,
  type Journal,
  type Entry,
} from "./log";
import type { ExerciseId } from "../exercises/library";
import { t, locale } from "../preferences";
import { weightLabel } from "../catalog/catalog";
const props = defineProps<{
  journal: Journal;
  gym?: GymRef;
  id: ExerciseId;
  entry?: Entry;
  compact?: boolean;
}>();
defineEmits<{
  advise: [command: AdviceCommand];
}>();
const today = useToday();
const view = computed(() =>
  progressView(props.journal, props.id, props.entry, today.value, props.gym),
);
const info = computed(() => view.value.info);
const location = computed(() =>
  needsStation(props.id)
    ? (props.gym?.name ?? t("Без зала", "No gym"))
    : undefined,
);
const unit = computed(() =>
  timed(props.id) ? t("с", "s") : t("повт.", "reps"),
);
const number = (n: number) =>
  n.toLocaleString(locale.value, { maximumFractionDigits: 10 });
const date = (time: number) =>
  new Date(time).toLocaleDateString(locale.value, {
    day: "numeric",
    month: "short",
  });
const summary = computed(() =>
  info.value?.last.sets
    .map((s) =>
      [
        s.side === "left"
          ? t("Л", "L")
          : s.side === "right"
            ? t("П", "R")
            : requiresSide(props.id)
              ? "?"
              : "",
        s.seconds !== undefined
          ? s.seconds + " " + unit.value
          : repsOnly(props.id)
            ? String(s.reps)
            : number(s.assistanceKg ?? s.weight) + " × " + s.reps,
      ]
        .filter(Boolean)
        .join(" "),
    )
    .join("  ·  "),
);
const labels = computed(() => ({
  priorPain: t(
    "Ранее отмечена боль. Подсказки по нагрузке приостановлены.",
    "Previous pain reported. Load suggestions are paused.",
  ),
  pain: t(
    "Отмечена боль. Подсказки по нагрузке приостановлены.",
    "Pain reported. Load suggestions are paused.",
  ),
  partial: t(
    "Одно из занятий завершено частично. Проверьте план без переноса пропущенных подходов.",
    "One session was partial. Review the plan without adding missed sets.",
  ),
  ambiguous: t(
    "Нет однозначного совпадения рабочих подходов.",
    "Working sets cannot be matched unambiguously.",
  ),
  station: t(
    "Для сравнения нужен тот же тренажёр с тем же обозначением.",
    "Comparison requires the same machine with the same label.",
  ),
  side: t(
    "Стороны не указаны или их порядок отличается.",
    "Sides are missing or in a different order.",
  ),
  changed: t(
    "Изменился способ учёта нагрузки или версия упражнения.",
    "Load basis or exercise revision changed.",
  ),
  dose: t(
    "Состав подходов или цель отличаются. Проверьте план.",
    "Set structure or targets differ. Review the plan.",
  ),
  gap: t(
    "Между занятиями был пропуск. Сверьте цель с текущими возможностями.",
    "There was a missed cycle. Reassess the target.",
  ),
  different: t(
    "Вес различается. Ориентируйтесь на результаты отдельных подходов.",
    "Loads differ. Review the individual sets.",
  ),
  first: t(
    "Пока один результат. Используйте его как ориентир.",
    "One result so far. Use it as a reference.",
  ),
  range: timed(props.id)
    ? t(
        "Сохраняйте заданное время удержания.",
        "Keep the prescribed hold time.",
      )
    : t(
        "Работайте в заданном диапазоне повторов.",
        "Work within the target rep range.",
      ),
  effort: t(
    "Для пересмотра укажите запас повторов после каждого подхода.",
    "Log reps in reserve for each set to reassess.",
  ),
  reserve: t(
    "Для пересмотра задайте целевой RIR в программе.",
    "Set a target RIR in the program to reassess.",
  ),
  repeat: t(
    "Ориентир на следующее занятие — повторить результат.",
    "Aim to repeat this performance next time.",
  ),
  review: t(
    "Результат ниже цели по повторам, времени или запасу. Проверьте, стоит ли снизить нагрузку.",
    "Reps, time or reserve fell below target. Consider whether a lower load is appropriate.",
  ),
  confirm: timed(props.id)
    ? t(
        "Отметьте наличие боли для каждого удержания в двух тренировках.",
        "Record pain feedback for every hold in both workouts.",
      )
    : t(
        "Подтвердите цель и запас повторов в двух занятиях подряд. Отметьте, была ли боль.",
        "Confirm the target and reserve in two consecutive sessions. Record whether you felt pain.",
      ),
  ...progressionLabels(),
  check: ceilingLabel(props.id, info.value?.last.sets[0]?.assistanceKg),
}));
const custom = ref("");
const canRepeat = computed(() =>
  props.entry?.sets
    .filter(isWorkSet)
    .every((s) => !s.done && s.weight === "" && s.reps === ""),
);
function delta(values: number[]) {
  const n = values.at(-1)! - values.at(-2)!;
  return (n > 0 ? "+" : "") + n;
}
</script>
<template>
  <label class="station" v-if="entry && needsStation(id)"
    >{{ t("Тренажёр · для сравнения", "Machine · for comparison") }}
    <input
      :value="entry.station"
      maxlength="48"
      :placeholder="t('Например, блок № 3', 'e.g. cable #3')"
      :disabled="!!entry.decision || entry.sets.some((s) => s.done)"
      @input="
        $emit('advise', { station: ($event.target as HTMLInputElement).value })
      "
    />
  </label>
  <ExerciseNotes
    v-if="entry"
    :id
    :entry
    @station="$emit('advise', { station: $event })"
  />
  <div
    v-if="view.warning && (!info || entry)"
    class="insight warning"
    role="status"
  >
    {{ labels[view.warning] }}
  </div>
  <small v-else-if="!entry && location && !info">
    {{ location }} ·
    {{
      t(
        "Нет сопоставимых результатов для этого тренажёра.",
        "No comparable results for this machine.",
      )
    }}
  </small>
  <component
    :is="compact ? 'details' : 'div'"
    v-else-if="info && !entry?.decision"
    class="disclosure"
  >
    <summary v-if="compact">
      {{ t("Прошлый раз", "Last time") }} ·
      {{ summary || t("Подробнее", "Details") }}
    </summary>
    <div class="insight">
      <div class="line">
        <strong>{{
          entry
            ? t("Прошлый раз", "Last time")
            : t("Последняя тренировка", "Latest workout")
        }}</strong><small>{{ date(info.last.time) }}</small>
      </div>
      <small v-if="!entry && location"
        >{{ location }} ·
        {{ info.last.station || t("Без метки", "Unlabeled") }}</small
      >
      <div v-if="summary" class="facts">{{ summary }}</div>
      <small v-if="!repsOnly(id) && !timed(id)"
        >{{ weightLabel(id) }} × {{ t("повторы", "reps") }}</small
      >
      <small v-if="info.last.sets.some((s) => s.rir !== undefined)"
        >RIR · {{ info.last.sets.map((s) => s.rir ?? "—").join(" / ") }}</small
      >
      <template v-if="info.trend.length > 1">
        <div
          class="series"
          v-for="row in info.series"
          :key="row.side ?? 'both'"
        >
          <div class="line">
            <strong
              >{{
                row.side
                  ? row.side === "left"
                    ? t("Левая", "Left")
                    : t("Правая", "Right")
                  : t("Всего", "Total")
              }}
              · {{ row.values.at(-1) }} {{ unit }}</strong
            >
            <b>{{ delta(row.values) }} {{ unit }}</b>
          </div>
          <div v-if="!entry" class="chart">
            <div v-for="(v, i) in row.values" :key="i" class="column">
              <span>{{ v }}</span>
              <i
                :style="{ height: (v / Math.max(...row.values)) * 42 + 'px' }"
              ></i>
            </div>
          </div>
          <small
            >{{ t("К результату за", "Compared with") }}
            {{ date(info.previous!.time) }} · {{ row.values.at(-2) }} →
            {{ row.values.at(-1) }}</small
          >
        </div>
        <small v-if="!entry && info.trend.length > 2"
          >{{ date(info.trend.at(-1)!.time) }} – {{ date(info.last.time) }} ·
          {{ t("Сопоставимые занятия", "Comparable sessions") }}</small
        >
      </template>
      <strong v-if="info.loadChange"
        >{{
          assisted(id)
            ? t("Противовес при тех же повторах", "Assistance at equal reps")
            : t("Вес при тех же повторах", "Load at equal reps")
        }}
        · {{ number(info.loadChange.before) }} →
        {{ number(info.loadChange.after) }} {{ t("кг", "kg") }}</strong
      >
      <strong class="next"
        >{{
          entry ? t("На сегодня", "Today") : t("В следующий раз", "Next time")
        }}<template
          v-if="info.baseline !== undefined && info.action !== 'check'"
        >
          · {{ assisted(id) ? t("Противовес ", "Assistance ") : ""
          }}{{ number(info.baseline) }} {{ t("кг", "kg") }}</template
        ></strong
      >
      <div :class="{ warning: !!view.warning }">
        {{
          info.action === "raise" && timed(id)
            ? labels.raiseTime
            : labels[info.action]
        }}
        <strong v-if="info.suggestedMin !== undefined">
          {{ t("Новый минимум", "Suggested minimum") }} ·
          {{ info.suggestedMin }} {{ unit }}</strong
        >
      </div>
      <small
        v-if="
          !entry && !view.warning && info.slot?.max && info.action !== 'dose'
        "
        >{{ t("Цель", "Target") }} · {{ info.slot.min }}–{{ info.slot.max }}
        {{ unit }}
        <template v-if="info.slot.targetRir !== undefined">
          · RIR {{ info.slot.targetRir }}</template
        ></small
      >
      <details v-if="info.previous && !info.difference && !entry">
        <summary>{{ t("Какие подходы сравнили", "Compared sets") }}</summary>
        <div
          v-for="row in [info.previous, info.last]"
          :key="row.sessionId ?? row.time"
        >
          <small
            >{{ date(row.time) }} ·
            {{
              row.sets
                .map(
                  (s) =>
                    (s.seconds ?? s.reps) +
                    " " +
                    unit +
                    (s.rir !== undefined ? " (RIR " + s.rir + ")" : ""),
                )
                .join(" · ")
            }}</small
          >
        </div>
      </details>
      <template v-if="entry && info.baseline !== undefined && canRepeat">
        <div class="wrap">
          <button
            type="button"
            class="pill acid"
            @click="$emit('advise', { response: 'repeat' })"
          >
            {{
              assisted(id)
                ? t("Взять противовес", "Use assistance")
                : t("Повторить вес", "Repeat load")
            }}
          </button>
          <button
            type="button"
            class="plain"
            @click="$emit('advise', { response: 'dismiss' })"
          >
            {{ t("Пропустить", "Dismiss") }}
          </button>
        </div>
        <details>
          <summary>
            {{
              assisted(id)
                ? t("Свой противовес", "Custom assistance")
                : t("Указать другой вес", "Custom load")
            }}
          </summary>
          <div class="custom">
            <input
              :aria-label="weightLabel(id)"
              :placeholder="weightLabel(id)"
              inputmode="decimal"
              v-model="custom"
            />
            <button
              type="button"
              class="pill acid"
              :disabled="!validWeight(id, custom)"
              @click="$emit('advise', { response: 'custom', weight: custom })"
            >
              {{ t("Применить", "Apply") }}
            </button>
          </div>
        </details>
      </template>
    </div>
  </component>
  <small v-else-if="entry?.decision && entry.decision.response !== 'dismiss'">{{
    t("Вес подставлен. Его можно изменить.", "Load filled in. You can edit it.")
  }}</small>
</template>
<style scoped>
.disclosure > summary {
  font: var(--type-label);
  cursor: pointer;
  overflow-wrap: anywhere;
}

summary {
  cursor: pointer;
  padding: 6px 0;
}
.custom {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 6px;
}
.insight,
.station {
  display: grid;
  gap: 7px;
  min-width: 0;
  font-size: 14px;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.insight {
  background: var(--panel);
  padding: 14px;
  border-radius: var(--radius);
}
.line {
  display: flex;
  gap: 8px;
  justify-content: space-between;
  align-items: center;
}
.facts {
  font-weight: 700;
  font-size: 17px;
  font-variant-numeric: tabular-nums;
}
.series,
.next {
  margin-top: 4px;
  padding-top: 9px;
  border-top: 1px solid var(--border);
}
.series b {
  background: var(--bg);
  padding: 3px 9px;
  border-radius: 8px;
  white-space: nowrap;
}
.chart {
  display: flex;
  gap: 6px;
  margin-block: 6px;
  align-items: end;
}
.column {
  display: grid;
  flex: 1;
  text-align: center;
  font: var(--type-label);
  gap: 3px;
}
.column i {
  background: var(--muted);
  border-radius: 4px;
}
.column:last-child i {
  background: var(--accent);
  box-shadow: var(--outline);
}
small,
.station {
  color: var(--muted);
  font-size: 13px;
}
input::placeholder {
  color: var(--muted);
  opacity: 1;
}
input {
  min-width: 0;
  background: var(--bg);
  color: var(--text);
  border: 1px solid var(--muted);
  border-radius: var(--radius);
  font: 16px var(--font-body);
  min-height: 44px;
  padding: 8px;
}
.warning {
  color: var(--error);
}
button {
  min-height: 44px;
}
</style>
