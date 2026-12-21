<script setup lang="ts">
import { t } from "../../preferences";
import { muscleNames } from "../../exercises/domain/muscleRoles";
import { englishNames } from "../../exercises/presentation/englishNames";
import type { dayReport } from "../sessionReport";
defineProps<{
  credits: ReturnType<typeof dayReport>["credits"];
  exclusions: boolean;
}>();
</script>
<template>
  <details v-if="credits.length">
    <summary>{{ t("Подходы по мышцам", "Sets by muscle") }}</summary>
    <small>{{
      t(
        "Выполнено из запланированных по вашим отметкам. Парные подходы считаются по одной стороне.",
        "Completed vs planned using your marks. Paired sets count once per side.",
      )
    }}</small>
    <small v-if="exclusions">{{
      t(
        "Замены и дополнительные подходы в эту таблицу не входят.",
        "Substitutions and extra sets are excluded here.",
      )
    }}</small>
    <div class="item line" v-for="c in credits" :key="c.muscle + c.kind">
      <span
        >{{ t(muscleNames[c.muscle], englishNames[c.muscle])
        }}<small>{{
          c.kind === "direct"
            ? t("Прямые", "Direct")
            : t("Косвенные", "Indirect")
        }}</small></span
      >
      <strong v-if="c.left === c.right">{{ c.left }} / {{ c.planned }}</strong>
      <span v-else class="split"
        >{{ t("Л", "L") }} {{ c.left }} / {{ c.planned }}<br />{{ t("П", "R") }}
        {{ c.right }} / {{ c.planned }}</span
      >
    </div>
  </details>
</template>
<style scoped>
.item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  font: var(--type-label);
  border-top: 1px solid var(--border);
  padding: 11px 0;
}
strong,
.split {
  flex: none;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
strong {
  font: var(--type-action);
}
small {
  display: block;
  margin: 3px 0;
}
details {
  background: var(--panel);
  padding: 0 12px;
  border-radius: var(--radius);
  margin-top: 6px;
}
summary {
  font: var(--type-label);
  padding: 14px 0;
  cursor: pointer;
}
details .item:first-of-type {
  margin-top: 12px;
}
</style>
