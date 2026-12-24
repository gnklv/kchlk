<script setup lang="ts">
import { t, locale } from "../../preferences";
import { title } from "../../catalog/catalog";
import type { nextCycle } from "../nextCycle";
import { formatPlanDate } from "./formatPlanDate";
type Review = NonNullable<ReturnType<typeof nextCycle>>;
defineProps<{
  weeks?: NonNullable<Review["blockWeeks"]>;
  adjustment?: Review["adjustment"];
}>();
function mean(values: number[]) {
  return values.length
    ? (values.reduce((a, b) => a + b, 0) / values.length).toLocaleString(
        locale.value,
        { maximumFractionDigits: 1 },
      )
    : "—";
}
defineEmits<{ jump: [] }>();
</script>
<template>
  <section class="block-review">
    <template v-if="weeks">
      <strong>{{ t("Нагрузка по неделям", "Weekly workload") }}</strong>
      <table>
        <thead>
          <tr>
            <th>{{ t("Неделя", "Week") }}</th>
            <th>{{ t("Трен.", "Sessions") }}</th>
            <th>{{ t("Подх.", "Sets") }}</th>
            <th>{{ t("До · /5", "Before · /5") }}</th>
            <th>{{ t("После · /10", "After · /10") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="w in weeks" :key="w.week">
            <th scope="row">{{ w.week }}</th>
            <td>{{ w.completed + w.partial }}</td>
            <td>{{ w.workSets }}</td>
            <td>{{ mean(w.readiness) }}</td>
            <td>{{ mean(w.exertion) }}</td>
          </tr>
        </tbody>
      </table>
      <small>{{
        t(
          "Рабочие подходы с учётом частичных тренировок и каждой стороны отдельно. До — среднее самочувствие, после — средняя тяжесть тренировки. Только заполненные оценки.",
          "Work sets include partial sessions and count each side separately. Before and after show average readiness and effort using recorded ratings only.",
        )
      }}</small>
    </template>
    <template v-if="adjustment">
      <strong class="change"
        >{{ t("День", "Day") }} {{ adjustment.day }} ·
        {{ title(adjustment.slot.exerciseId) }} · {{ t("Подходы", "Sets") }}
        {{ adjustment.slot.sets }} →
        {{ adjustment.slot.sets + (adjustment.reason === "addSet" ? 1 : -1) }}
      </strong>
      <p>
        {{
          adjustment.reason === "addSet"
            ? t(
                "Три недели с запасом и хорошим самочувствием. Дополнительный подход укладывается в лимит времени.",
                "Three weeks with extra reserve and good readiness. Another set fits your time budget.",
              )
            : t(
                "Три недели подряд запас в последнем подходе ниже цели. Как минимум дважды нагрузка была высокой или самочувствие низким.",
                "Final-set reserve fell short for three weeks. At least two workouts had high effort or low readiness.",
              )
        }}
      </p>
      <details>
        <summary>
          {{ t("Какие результаты учтены", "View supporting results") }} ·
          {{ t("цель", "target") }} RIR {{ adjustment.slot.targetRir }}
        </summary>
        <small v-for="o in adjustment.observations" :key="o.week"
          >{{ formatPlanDate(o.date) }} · {{ o.reps }}
          {{ t("повт. всего", "total reps") }} · RIR {{ o.rir }} ·
          {{ o.readiness }}/5 · {{ o.exertion }}/10</small
        >
      </details>
      <button type="button" class="pill" @click="$emit('jump')">
        {{ t("К изменению", "Go to change") }} ↓
      </button>
    </template>
  </section>
</template>
<style scoped>
.block-review {
  display: grid;
  gap: 10px;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
}
table {
  width: 100%;
  font: var(--type-label);
  font-variant-numeric: tabular-nums;
  border-collapse: collapse;
  text-align: right;
}
th,
td {
  padding: 7px 1px;
  border-bottom: 1px solid var(--border);
}
th:first-child {
  text-align: left;
}
small {
  display: block;
  color: var(--muted);
  line-height: 1.4;
}
.change {
  padding-left: 10px;
  border-left: 3px solid var(--indicator);
}
p {
  margin: 0;
}
.pill {
  justify-self: start;
  min-height: 44px;
}
summary {
  cursor: pointer;
  padding: 8px 0;
}
</style>
