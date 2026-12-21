<script setup lang="ts">
import VolumeEvidence from "./VolumeEvidence.vue";
import { computed, ref, watch, nextTick } from "vue";
import { useToday } from "./useToday";
import { progressionLabels } from "../../training/progressionLabels";
import { title } from "../../catalog/catalog";
import { resultLabel } from "../../training/resultLabel";
import { t } from "../../preferences";
import type { Session } from "../../training/log";
import type { Sample } from "../../training/exerciseHistory";
import type { TrainingPreferences } from "../../profile/profile";
import type {
  ProgramCommand,
  ProgramInput,
  ProgramState,
  ProgramSlot,
} from "../domain/programState";
import { dose } from "./dose";
import { nextCycle, cycleInput, proposedSlot } from "../nextCycle";
import { estimateDay } from "../firstWeek";
import UiButton from "../../ui/UiButton.vue";
import ProgramEditor from "./ProgramEditor.vue";
const props = defineProps<{
  state: ProgramState;
  sessions: Session[];
  preferences?: TrainingPreferences;
  disabled: boolean;
}>();
const emit = defineEmits<{ command: [command: ProgramCommand] }>();
const today = useToday();
const review = computed(() =>
  nextCycle(props.state, props.sessions, today.value),
);
const accepted = ref<string[]>([]);
const editing = ref(false);
const root = ref<HTMLElement>();
function edit(value: boolean) {
  editing.value = value;
  nextTick(() => root.value?.closest("dialog")?.scrollTo(0, 0));
}
function back() {
  if (!editing.value) return false;
  if (
    confirm(t("Вернуться без сохранения правок?", "Discard edits and return?"))
  )
    edit(false);
  return true;
}
defineExpose({ back });
const initial = review.value;
const stale = computed(
  () =>
    !review.value ||
    review.value.active.revisionId !== initial?.active.revisionId ||
    review.value.cycle !== initial?.cycle,
);
watch(review, () => {
  accepted.value = [];
});
const plan = computed(
  () => review.value && cycleInput(review.value, accepted.value),
);
const reasons = computed(() => ({
  ...progressionLabels(),
  reduce: t(
    "Можно попробовать на один подход меньше. Остальные цели сохранятся.",
    "Try one fewer set while keeping other targets unchanged.",
  ),
  raise: t(
    "Два цикла подряд во всех подходах было больше минимума с нужным запасом. Можно поднять минимум на один повтор при том же весе.",
    "All sets beat the minimum with enough reserve in both cycles. Raise the lower bound by one rep at the same load.",
  ),
  rest: t(
    "Дважды не хватило повторов в последнем подходе. Можно увеличить отдых при том же весе.",
    "The final set fell short twice. Try more rest at the same load.",
  ),
  pain: t(
    "Отмечена боль. Пересмотрите упражнение перед повтором.",
    "Pain recorded. Review this exercise before repeating.",
  ),
  feedback: t(
    "Для сравнения укажите целевой RIR, запас и наличие боли в каждом подходе.",
    "Set a target RIR and log reserve and pain for each set.",
  ),
  missing: t(
    "Нет сопоставимых подходов по плану.",
    "No matching planned sets.",
  ),
  first: t(
    "Для сравнения нужны два завершённых цикла подряд.",
    "Two consecutive completed cycles are needed.",
  ),
  changed: t(
    "Вес, план или условия изменились.",
    "Load, plan or conditions changed.",
  ),
  unsupported: t(
    "Оставьте цель или скорректируйте её вручную.",
    "Keep this target or edit it manually.",
  ),
  keep: t("Сохраните текущий диапазон.", "Keep the current range."),
  partial: t("Тренировка завершена частично.", "Workout partially completed."),
  skipped: t("День пропущен.", "Skipped day."),
  station: t("Проверьте метку тренажёра.", "Check the machine label."),
}));
function result(sample: Sample, slot: ProgramSlot) {
  const details = sample.sets
    .map((s) => {
      const side =
        s.side === "left"
          ? t("Л ", "L ")
          : s.side === "right"
            ? t("П ", "R ")
            : "";
      return (
        side +
        resultLabel(slot.exerciseId, s) +
        (s.rir !== undefined ? " (RIR " + s.rir + ")" : "")
      );
    })
    .join(" · ");
  return [sample.station, details].filter(Boolean).join(" · ");
}
function save(input?: ProgramInput) {
  const current = review.value;
  if (!current || stale.value || props.disabled) return;
  emit(
    "command",
    input
      ? {
          kind: "advance",
          baseId: current.active.revisionId,
          cycle: current.cycle,
          input,
        }
      : { kind: "repeat", revisionId: current.active.revisionId },
  );
}
</script>
<template>
  <div class="stack" ref="root">
    <p role="alert" v-if="stale">
      {{
        t(
          "План изменился. Откройте цикл заново.",
          "Plan changed. Reopen the cycle.",
        )
      }}
    </p>
    <template v-else-if="review && plan">
      <ProgramEditor
        :state
        v-if="editing"
        :initial="plan"
        :draft="[]"
        :sessions
        :preferences
        :disabled
        next-cycle
        @save="save"
      />
      <template v-else>
        <strong
          >{{ review.active.name }} · {{ t("Цикл", "Cycle") }}
          {{ review.cycle + 1 }}</strong
        >
        <small>{{
          t(
            "Отметьте нужные изменения. Остальные цели сохранятся. Даты назначаются отдельно.",
            "Select the changes you want. Other targets stay the same. Schedule dates separately.",
          )
        }}</small>
        <section v-for="(day, i) in review.days" :key="day.dayId">
          <div class="row">
            <b>{{ t("День", "Day") }} {{ i + 1 }}</b
            ><small
              >≈ {{ estimateDay(plan.days[i]!.slots)?.minutes }}
              {{ t("мин", "min") }}</small
            >
          </div>
          <article v-for="r in day.rows" :key="r.slot.slotId">
            <strong>{{ title(r.slot.exerciseId) }}</strong>
            <small>{{ dose(r.slot) }}</small>
            <details v-if="r.current?.sets.length">
              <summary>
                {{ t("Результаты", "Results") }} ·
                {{
                  r.current.sets.map((s) => s.reps ?? s.seconds).join(" / ") +
                  (r.slot.load === "duration" ? t(" с", " s") : "")
                }}
              </summary>
              <small v-if="r.prior"
                >{{ t("Цикл", "Cycle") }} {{ review.cycle - 1 }} ·
                {{ result(r.prior, r.slot) }}</small
              >
              <small
                >{{ t("Цикл", "Cycle") }} {{ review.cycle }} ·
                {{ result(r.current, r.slot) }}</small
              >
            </details>
            <VolumeEvidence
              v-if="r.evidence"
              :rows="r.evidence"
              :target="r.slot.targetRir!"
            />
            <p>{{ reasons[r.reason] }}</p>
            <label
              v-if="
                r.reason === 'raise' ||
                r.reason === 'rest' ||
                r.reason === 'reduce'
              "
            >
              <input
                type="checkbox"
                v-model="accepted"
                :value="r.slot.slotId"
              />
              {{
                r.reason === "reduce"
                  ? t("Подходы", "Sets") +
                    " · " +
                    r.slot.sets +
                    " → " +
                    proposedSlot(r).sets
                  : r.reason === "raise"
                    ? t("Минимум повторов", "Min reps") +
                      " · " +
                      r.slot.min +
                      " → " +
                      proposedSlot(r).min!
                    : t("Отдых", "Rest") +
                      " · " +
                      r.slot.restSeconds +
                      " → " +
                      proposedSlot(r).restSeconds +
                      t(" с", " s")
              }}
            </label>
          </article>
        </section>
        <UiButton
          v-if="accepted.length"
          :disabled
          icon="check"
          @click="save(plan)"
          >{{ t("Применить и создать цикл", "Apply and create cycle") }} ·
          {{ accepted.length }}</UiButton
        >
        <UiButton :disabled variant="secondary" @click="edit(true)">{{
          t("Изменить план", "Edit plan")
        }}</UiButton>
        <UiButton
          :disabled
          :variant="accepted.length ? 'ghost' : 'primary'"
          icon="reset"
          @click="save()"
          >{{ t("Повторить без изменений", "Repeat unchanged") }}</UiButton
        >
      </template>
    </template>
  </div>
</template>
<style scoped>
.stack {
  grid-template-columns: minmax(0, 1fr);
}
section {
  padding: 14px;
  border-radius: var(--radius);
  background: var(--panel);
}
.row {
  justify-content: space-between;
}
b {
  font: var(--type-action);
}
article {
  margin-top: 12px;
  padding-top: 12px;
  border-top: 1px solid var(--border);
}
strong,
small {
  display: block;
}
small {
  margin-top: 4px;
}
summary,
label {
  cursor: pointer;
  font: var(--type-label);
  padding: 10px 0;
}
summary {
  font-size: 13px;
}
label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px;
  margin-top: 10px;
  background: var(--bg);
  border-radius: 10px;
}
label:has(:checked) {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
input {
  width: 20px;
  height: 20px;
  accent-color: var(--text);
  flex: none;
}
p {
  font-size: 14px;
  line-height: 1.4;
  margin-top: 6px;
}
</style>
