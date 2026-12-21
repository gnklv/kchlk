<script setup lang="ts">
import { computed } from "vue";
import { title } from "../../catalog/catalog";
import { t } from "../../preferences";
import {
  replacementPlan,
  type ProgramCommand,
  type runningDay,
} from "../domain/program";
import type { Entry } from "../../training/log";
import ReplacementPicker from "./ReplacementPicker.vue";
import type { ExerciseId } from "../../exercises/library";

const props = defineProps<{
  entry: Entry;
  draft: Entry[];
  run: NonNullable<ReturnType<typeof runningDay>>;
  disabled: boolean;
}>();
const emit = defineEmits<{ replace: [command: ProgramCommand] }>();
const targets = computed(
  () =>
    props.run.occurrence.attempts?.filter(
      (a) => a.entryId === props.entry.entryId,
    ) ?? [],
);
const slot = computed(() =>
  props.run.day.slots.find((s) => s.slotId === targets.value[0]?.slotId),
);
const plan = computed(() => replacementPlan(props.entry, props.run.occurrence));

const split = computed(
  () =>
    targets.value.length !==
    (slot.value?.sets ?? 0) * (slot.value?.sideBasis ? 2 : 1),
);
function replace(exerciseId: ExerciseId) {
  const { warmups, drops, paired } = plan.value;
  const message = [
    t(
      `Заменить на «${title(exerciseId)}» только сегодня?`,
      `Switch to ${title(exerciseId)} for today only?`,
    ),
    t(
      "Выполненные подходы сохранятся. Оставшиеся плановые подходы начнутся с пустых полей.",
      "Completed sets stay in the log. Remaining planned sets will start with blank fields.",
    ),
    warmups
      ? t(
          `Уберём невыполненные разминочные подходы (${warmups}).`,
          `Pending warm-up sets will be removed (${warmups}).`,
        )
      : "",
    drops
      ? t(
          `Уберём оставшиеся этапы дроп-сета (${drops}).`,
          `Pending drop stages will be removed (${drops}).`,
        )
      : "",
    paired
      ? t(
          "Оставшиеся пары суперсета разделятся.",
          "Remaining superset pairs will be unlinked.",
        )
      : "",
  ]
    .filter(Boolean)
    .join("\n\n");
  if (confirm(message))
    emit("replace", {
      kind: "replace",
      occurrenceId: props.run.occurrence.id,
      entryId: props.entry.entryId,
      exerciseId,
    });
}
</script>
<template>
  <div v-if="slot" class="target">
    <small
      >{{ t("По плану", "Planned") }} · {{ split ? targets.length : slot.sets }}
      {{
        !split && slot.sideBasis
          ? t("на сторону", "per side")
          : t("подх.", "sets")
      }}<template v-if="slot.min">
        × {{ slot.min }}{{ slot.max !== slot.min ? "–" + slot.max : "" }}
        {{
          slot.load === "duration" ? t("с", "s") : t("повт.", "reps")
        }}</template
      ><template v-if="slot.targetRir !== undefined">
        · RIR {{ slot.targetRir }}</template
      ><template v-if="slot.restSeconds">
        · {{ t("Отдых", "Rest") }} {{ slot.restSeconds }}
        {{ t("с", "s") }}</template
      ></small
    >
    <small v-if="slot.exerciseId !== entry.id"
      >{{ t("По исходному плану", "Originally planned") }} ·
      {{ title(slot.exerciseId) }}</small
    >
    <ReplacementPicker
      v-if="plan.remaining.length"
      :source="entry.id"
      :used="draft.map((e) => e.id)"
      :disabled
      today
      @pick="replace"
    />
  </div>
</template>
<style scoped>
.target {
  display: grid;
  gap: 5px;
  border-inline-start: 3px solid var(--accent);
  padding-inline-start: 10px;
}
</style>
