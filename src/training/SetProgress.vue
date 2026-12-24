<script setup lang="ts">
import { t } from "../preferences";
defineProps<{
  work: number;
  warmups: number;
  plan?: { completed: number; planned: number };
  day?: number;
}>();
</script>
<template>
  <div class="progress">
    <div class="line">
      <span
        ><template v-if="day">{{ t("День", "Day") }} {{ day }} · </template
        >{{
          plan
            ? t("Подходы по плану", "Planned sets done")
            : t("Рабочие подходы", "Work sets")
        }}</span
      >
      <strong
        >{{ plan ? plan.completed : work
        }}<template v-if="plan">
          <span>/ {{ plan.planned }}</span></template
        ></strong
      >
    </div>
    <div v-if="plan" class="track" aria-hidden="true">
      <i :style="{ width: (100 * plan.completed) / plan.planned + '%' }" />
    </div>
    <div class="extras" v-if="warmups || (plan && work > plan.completed)">
      <small v-if="plan && work > plan.completed"
        >{{ t("Сверх плана", "Extra sets") }} ·
        {{ work - plan.completed }}</small
      >
      <small v-if="warmups"
        >{{ t("Разминочные подходы", "Warm-up sets") }} · {{ warmups }}</small
      >
    </div>
  </div>
</template>
<style scoped>
.progress {
  padding: 12px 14px;
  background: var(--panel);
  border-radius: var(--radius);
}
.line,
.extras {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
  font: var(--type-label);
}
strong {
  font: var(--type-heading);
  color: var(--indicator);
  white-space: nowrap;
}
strong span {
  font-size: 22px;
  color: var(--muted);
}
.track {
  height: 7px;
  margin: 9px 1px 3px;
  transform: skew(-15deg);
  background: var(--border);
}
i {
  display: block;
  height: 100%;
  background: var(--indicator);
}
.extras {
  margin-top: 10px;
  flex-wrap: wrap;
}
</style>
