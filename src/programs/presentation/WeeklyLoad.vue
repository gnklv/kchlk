<script setup lang="ts">
import { computed } from "vue";
import { t } from "../../preferences";
import {
  weeklyLoad,
  type LoadDay,
  type RecentLoad,
} from "../domain/weeklyLoad";
import { muscleLabel, recoveryRule } from "./recoveryText";

const props = defineProps<{ days: readonly LoadDay[]; history: RecentLoad }>();
const load = computed(() => weeklyLoad(props.days, props.history));
const rows = computed(() =>
  [...load.value.rows].sort(
    ([, a], [, b]) => b.direct - a.direct || b.indirect - a.indirect,
  ),
);
</script>
<template>
  <div class="weekly">
    <p v-if="load.conflicts.length" role="status">
      {{ t("Мало времени на восстановление", "Short recovery interval") }} ·
      {{ load.conflicts.map(muscleLabel).join(", ") }}
    </p>
    <details>
      <summary>
        {{ t("Пример нагрузки за неделю", "Sample weekly workload") }}
      </summary>
      <small
        >{{
          t(
            "Пример, если начать сегодня. Дни тренировок",
            "Example starting today. Training days",
          )
        }}
        · {{ load.offsets.map((d) => d + 1).join(" / ") }}.
        {{
          t(
            "Учитываем недавние тренировки. Даты можно выбрать в календаре.",
            "Recent sessions are included in recovery estimates. Choose actual dates in the calendar.",
          )
        }}</small
      >
      <small>{{
        t(
          "Оценка подходов на сторону. По умолчанию основные мышцы получают прямую нагрузку, вспомогательные — косвенную. Ваши отметки имеют приоритет. Под названием мышцы показаны прямые подходы по тренировкам.",
          "Estimated sets per side. Primary muscles count as direct work and assisting muscles as indirect unless you override them. The breakdown shows direct sets per workout.",
        )
      }}</small>
      <table>
        <thead>
          <tr>
            <th>{{ t("Мышца", "Muscle") }}</th>
            <th>{{ t("Прямые", "Direct") }}</th>
            <th>{{ t("Косвенные", "Indirect") }}</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="[muscle, row] in rows" :key="muscle">
            <th scope="row">
              {{ muscleLabel(muscle)
              }}<small v-if="row.direct">{{ row.byDay.join(" / ") }}</small
              ><small v-if="row.conflicts.length"
                >{{ t("Проверьте интервал", "Check spacing") }} ·
                {{ row.conflicts.map((i) => i + 1).join(", ") }}</small
              >
            </th>
            <td>{{ row.direct || "—" }}</td>
            <td>{{ row.indirect || "—" }}</td>
          </tr>
        </tbody>
      </table>
      <small>{{ recoveryRule() }}</small>
    </details>
  </div>
</template>
<style scoped>
.weekly {
  background: var(--panel);
  border-radius: var(--radius);
  padding: 4px 14px;
}
details[open] {
  padding-bottom: 10px;
}
summary {
  padding-block: 10px;
  font: var(--type-label);
  cursor: pointer;
}
p {
  margin: 10px 0 4px;
  border-inline-start: 3px solid var(--accent);
  padding-inline-start: 10px;
}
small {
  display: block;
  margin-top: 8px;
  color: var(--muted);
}
table {
  width: 100%;
  margin-top: 12px;
  border-collapse: collapse;
  font-size: 0.8125rem;
  font-variant-numeric: tabular-nums;
}
th,
td {
  padding: 9px 2px;
  border-bottom: 1px solid var(--border);
  text-align: right;
}
th:first-child {
  text-align: left;
  overflow-wrap: anywhere;
}
th small {
  font-size: 0.75rem;
  font-weight: 400;
  margin-top: 3px;
}
</style>
