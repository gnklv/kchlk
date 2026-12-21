<script setup lang="ts">
import { computed } from "vue";
import { title, catalogIds } from "../../catalog/catalog";
import { t } from "../../preferences";
import {
  compatibleReplacement,
  type ProgramCommand,
  type runningDay,
} from "../domain/program";
import type { Entry } from "../../training/log";
import ExercisePicker from "../../catalog/ExercisePicker.vue";
import type { ExerciseId } from "../../exercises/library";

const props = defineProps<{
  entry: Entry;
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
const remaining = computed(
  () =>
    targets.value.filter((a) =>
      props.entry.sets.some((s) => s.setId === a.setId && !s.done),
    ).length,
);
const alternatives = computed(() =>
  catalogIds.filter((id) => compatibleReplacement(props.entry.id, id)),
);
const split = computed(
  () =>
    targets.value.length !==
    (slot.value?.sets ?? 0) * (slot.value?.sideBasis ? 2 : 1),
);
function replace(exerciseId: ExerciseId) {
  if (
    confirm(
      t(
        "Заменить оставшиеся подходы только сегодня? Ввод в незавершённых подходах сбросится.",
        "Replace remaining sets for today only? Unfinished inputs will be cleared.",
      ),
    )
  )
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
      >{{ t("Вместо", "Instead of") }} {{ title(slot.exerciseId) }}</small
    >
    <ExercisePicker
      v-if="remaining && alternatives.length"
      variant="compact"
      :disabled
      :options="alternatives"
      :label="t('Заменить сегодня', 'Replace today')"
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
