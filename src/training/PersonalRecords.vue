<script setup lang="ts">
import { computed } from "vue";
import { t, locale } from "../preferences";
import { title, weightLabel } from "../catalog/catalog";
import UiIcon from "../ui/UiIcon.vue";
import { resultLabel } from "./resultLabel";
import type { PersonalRecord } from "./personalRecords";
import { repsOnly, timed } from "./log";

defineProps<{ items: PersonalRecord[]; summary?: boolean }>();
defineEmits<{ reveal: [id: string] }>();
const labels = computed(() => ({
  weight: t("Максимальный вес", "Heaviest load"),
  assistance: t("Минимальный противовес", "Least assistance"),
  reps: t("Больше всего повторов", "Most reps"),
  hold: t("Самое долгое удержание", "Longest hold"),
}));
function context(r: PersonalRecord) {
  return [
    r.station,
    r.set.side === "left"
      ? t("Левая", "Left")
      : r.set.side === "right"
        ? t("Правая", "Right")
        : "",
    timed(r.id) || repsOnly(r.id) ? "" : weightLabel(r.id),
    new Date(r.at).toLocaleDateString(locale.value, { dateStyle: "medium" }),
  ]
    .filter(Boolean)
    .join(" · ");
}
function previous(r: PersonalRecord) {
  const unit =
    r.metric === "reps"
      ? t("повт.", "reps")
      : r.metric === "hold"
        ? t("с", "s")
        : t("кг", "kg");
  return (
    r.previous?.toLocaleString(locale.value, { maximumFractionDigits: 10 }) +
    " " +
    unit
  );
}
</script>
<template>
  <details v-if="items.length" class="bests" :open="summary">
    <summary>
      {{
        summary
          ? t("Новые рекорды", "New records")
          : t("Личные рекорды", "Personal records")
      }}
      <b>{{ items.length }}</b>
    </summary>
    <button
      type="button"
      v-for="r in items"
      :key="r.set.setId + r.metric"
      class="best"
      @click="$emit('reveal', r.set.setId)"
    >
      <span>
        <strong v-if="summary">{{ title(r.id) }}</strong>
        <small>{{
          r.metric === "reps" && !repsOnly(r.id)
            ? t("Повторы с этим весом", "Reps at this load")
            : labels[r.metric]
        }}</small>
        <span class="numbers"
          >{{ resultLabel(r.id, r.set) }}
          <small v-if="r.previous !== undefined"
            >{{ t("было", "was") }} {{ previous(r) }}</small
          ></span
        >
        <small>{{ context(r) }}</small>
      </span>
      <UiIcon name="right" />
    </button>
  </details>
</template>
<style scoped>
.bests {
  border: 1px solid var(--border);
  border-radius: var(--radius);
  margin-block: 6px 12px;
  overflow: hidden;
}
summary {
  cursor: pointer;
  padding: 14px;
  font: var(--type-label);
}
summary b {
  padding: 2px 8px;
  border-radius: 6px;
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
.best {
  border: 0;
  border-top: 1px solid var(--border);
  background: var(--panel);
  color: inherit;
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  text-align: left;
  gap: 8px;
  cursor: pointer;
  overflow-wrap: anywhere;
}
.best > span {
  display: grid;
  gap: 4px;
  min-width: 0;
}
.best :deep(svg) {
  flex: none;
}
small {
  font: var(--type-label);
  font-size: 13px;
  color: var(--muted);
}
.numbers {
  font: var(--type-title);
  font-size: 24px;
}
.numbers small {
  display: inline-block;
  margin-left: 4px;
}
</style>
