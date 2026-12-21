<script setup lang="ts">
import { computed } from "vue";
import { title } from "../../catalog/catalog";
import { t } from "../../preferences";
import type { ProgramCommand, runningDay } from "../domain/program";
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
const remaining = computed(
  () =>
    targets.value.filter((a) =>
      props.entry.sets.some((s) => s.setId === a.setId && !s.done),
    ).length,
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
        `Заменить на «${title(exerciseId)}» только сегодня? Ввод в оставшихся плановых подходах сбросится.`,
        `Switch to ${title(exerciseId)} for today only? Inputs in remaining planned sets will be cleared.`,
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
    <ReplacementPicker
      v-if="remaining"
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
