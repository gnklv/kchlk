<script setup lang="ts">
import { t } from "../../preferences";
import { title } from "../../catalog/catalog";
import { isExerciseId } from "../../exercises/library";
import ReportCredits from "./ReportCredits.vue";
import type { sessionReport } from "../sessionReport";
import UiIcon from "../../ui/UiIcon.vue";
defineProps<{
  compact?: boolean;
  report: NonNullable<ReturnType<typeof sessionReport>>;
}>();
function sides(left: number, right: number) {
  return t("Л", "L") + " " + left + " · " + t("П", "R") + " " + right;
}
</script>
<template>
  <section class="comparison">
    <h3 v-if="!compact">{{ t("Выполнение плана", "Plan results") }}</h3>
    <div v-for="row in report.rows" :key="row.slot.slotId" class="item">
      <div class="line">
        <span>{{ title(row.slot.exerciseId) }}</span><strong
          ><UiIcon v-if="row.done === row.planned" name="check" />{{
            row.done
          }}
          / {{ row.planned }}</strong
        >
      </div>
      <small v-if="row.slot.sideBasis"
        >{{ sides(row.left, row.right) }} · {{ row.slot.sets }}
        {{ t("по плану на сторону", "planned per side") }}</small
      >
      <small v-for="[id, count] in row.replacements" :key="id"
        >{{ t("Замена", "Substitution") }} · {{ title(id) }} ×
        {{ count }}</small
      >
      <small v-if="row.values.length"
        >{{
          row.slot.load === "duration"
            ? t("Секунды", "Seconds")
            : t("Повторы", "Reps")
        }}
        · {{ row.values.join(" / ") }}</small
      >
      <small v-if="row.slot.min !== undefined && row.done">
        {{ t("В диапазоне", "On target") }} ({{ row.slot.min
        }}{{ row.slot.max !== row.slot.min ? "–" + row.slot.max : "" }}
        {{ row.slot.load === "duration" ? t("с", "s") : t("повт.", "reps") }}) ·
        {{ row.inRange }} / {{ row.done }}
      </small>
    </div>
    <template v-if="report.extras.length">
      <h3>{{ t("Сверх плана", "Extra sets") }}</h3>
      <div
        class="item line"
        v-for="extra in report.extras"
        :key="extra.entryId"
      >
        <span>{{
          isExerciseId(extra.id) ? title(extra.id) : extra.id
        }}</span><strong>+{{ extra.count }}</strong>
      </div>
    </template>
    <ReportCredits
      v-if="!compact"
      :credits="report.credits"
      :exclusions="!!(report.replaced || report.extras.length)"
    />
  </section>
</template>
<style scoped>
h3 {
  font: var(--type-action);
  margin: 16px 0 6px;
}
.item {
  font: var(--type-label);
  border-top: 1px solid var(--border);
  padding: 11px 0;
}
.line,
strong {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
strong {
  flex: none;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
strong {
  font: var(--type-action);
  gap: 4px;
}
strong svg {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
  border-radius: 50%;
  padding: 2px;
  width: 19px;
  height: 19px;
}
small {
  display: block;
  margin: 3px 0;
}
</style>
