<script setup lang="ts">
import { computed } from "vue";
import type { Session } from "../../training/log";
import type { ProgramState } from "../domain/programState";
import { localDate } from "../domain/calendar";
import { extraRest, dailyWork, recoveryRows } from "../domain/recovery";
import { muscleLabel, recoveryRule, workloadText } from "./recoveryText";
import { formatPlanDate } from "./formatPlanDate";
import { t } from "../../preferences";
const props = defineProps<{
  sessions: Session[];
  programs?: ProgramState;
  at: number;
}>();
const rows = computed(() => {
  const date = localDate(new Date(props.at));
  const load = dailyWork(props.sessions, props.programs, date, date).get(date);
  return load ? recoveryRows(load, date) : [];
});
</script>
<template>
  <details v-if="rows.length" class="recovery">
    <summary>{{ t("Восстановление мышц", "Muscle recovery") }}</summary>
    <small>{{ recoveryRule() }}</small>
    <p>
      {{ t("Нагрузка за день", "Daily workload")
      }}<span>{{ t("В автоплане с", "Plan from") }}</span>
    </p>
    <div v-for="row in rows" :key="row.muscle">
      <span
        >{{ muscleLabel(row.muscle)
        }}<small>{{ workloadText(row.work) }}</small></span
      >
      <b :class="{ acid: extraRest(row.work) }">{{
        formatPlanDate(row.next)
      }}</b>
    </div>
    <small>{{
      t(
        "Учитываем основные мышцы и прямую нагрузку. Для односторонних упражнений показана более нагруженная сторона. Сохранённые даты остаются без изменений.",
        "Includes primary and directly targeted muscles. For unilateral work the more demanding side is shown. Saved dates stay unchanged.",
      )
    }}</small>
  </details>
</template>
<style scoped>
.recovery {
  font: var(--type-label);
  border-block: 1px solid var(--border);
  margin-top: 12px;
}
summary {
  cursor: pointer;
  padding: 15px 0;
}
p,
div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
p {
  color: var(--muted);
  font-size: 12px;
  margin: 16px 0 4px;
}
div {
  border-top: 1px solid var(--border);
  padding: 10px 0;
}
small {
  display: block;
  margin-top: 3px;
}
b {
  flex: none;
  padding: 5px 8px;
  border-radius: 6px;
  background: var(--panel);
}
b.acid {
  background: var(--accent);
}
details > small:last-child {
  padding-bottom: 14px;
}
</style>
