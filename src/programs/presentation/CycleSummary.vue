<script setup lang="ts">
import { computed } from "vue";
import { title } from "../../catalog/catalog";
import { t } from "../../preferences";
import { attemptsFor } from "../firstWeek";
import type { cycleSelection, nextCycle } from "../nextCycle";
import { blockStatus, type BlockLength } from "../domain/trainingBlock";
import { formatPlanDate } from "./formatPlanDate";

const props = defineProps<{
  review: NonNullable<ReturnType<typeof nextCycle>>;
  selection: ReturnType<typeof cycleSelection>;
  weeks?: BlockLength;
  today: string;
}>();
const minutes = computed(() =>
  props.selection.days.reduce(
    (sum, day) => ({
      before: sum.before + day.before,
      after: sum.after + day.after,
    }),
    { before: 0, after: 0 },
  ),
);
const changes = computed(() => {
  const current = props.review;
  return props.selection.preview.days.flatMap((day, i) =>
    day.slots.flatMap((slot, j) => {
      const before = current.days[i]!.rows[j]!.slot;
      const parts: string[] = [];
      if (before.exerciseId !== slot.exerciseId)
        parts.push("→ " + title(slot.exerciseId));
      if (before.sets !== slot.sets)
        parts.push(
          t("Подходы", "Sets") + " " + before.sets + " → " + slot.sets,
        );
      if (before.min !== slot.min)
        parts.push(
          (before.load === "duration"
            ? t("Минимум, с", "Minimum, s")
            : t("Мин. повторов", "Min reps")) +
            " " +
            before.min +
            " → " +
            slot.min,
        );
      if (before.restSeconds !== slot.restSeconds)
        parts.push(
          t("Отдых", "Rest") +
            " " +
            before.restSeconds +
            " → " +
            slot.restSeconds +
            t(" с", " s"),
        );
      return parts.length
        ? [
            {
              id: before.slotId,
              day: i + 1,
              name: title(before.exerciseId),
              text: parts.join(" · "),
            },
          ]
        : [];
    }),
  );
});

const selectedVolume = computed(() =>
  props.selection.preview.days.reduce(
    (sum, day) =>
      sum + day.slots.reduce((count, slot) => count + attemptsFor(slot), 0),
    0,
  ),
);
</script>
<template>
  <div class="summary">
    <template v-if="weeks">
      <strong
        >{{ t("Новый блок", "New block") }} · {{ weeks }}
        {{ t("нед.", "wk") }}</strong
      >
      <small
        >{{ formatPlanDate(today) }} –
        {{
          formatPlanDate(blockStatus({ weeks, start: today }, today).end)
        }}</small
      >
    </template>
    <strong v-else
      >{{ t("Следующий цикл", "Next cycle") }} · {{ review.cycle + 1 }}</strong
    >
    <div class="delta" v-for="item in changes" :key="item.id">
      <strong>{{ t("День", "Day") }} {{ item.day }} · {{ item.name }}</strong>
      <small>{{ item.text }}</small>
    </div>
    <p>
      {{ t("За цикл", "Per cycle") }} · {{ t("Подходы", "Sets") }}
      {{ review.volume.current
      }}<template v-if="selectedVolume !== review.volume.current">
        → {{ selectedVolume }}</template
      >
      · ≈ {{ minutes.before
      }}<template v-if="minutes.after !== minutes.before">
        → {{ minutes.after }}</template
      >
      {{ t("мин", "min") }}
    </p>
  </div>
</template>
<style scoped>
strong,
small {
  display: block;
}
small {
  margin-top: 4px;
}
p {
  font-size: 14px;
  line-height: 1.4;
  margin: 10px 0 0;
}
.delta {
  border-left: 3px solid var(--indicator);
  padding-left: 10px;
  margin-top: 12px;
}
</style>
