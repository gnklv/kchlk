<script setup lang="ts">
import { computed } from "vue";
import { blockStatus, type TrainingBlock } from "../domain/trainingBlock";
import { formatPlanDate } from "./formatPlanDate";
import { t } from "../../preferences";
const props = defineProps<{ block: TrainingBlock; today: string }>();
const status = computed(() => blockStatus(props.block, props.today));
</script>
<template>
  <div class="period">
    <strong>{{
      status.finished
        ? t("Блок завершён", "Block complete")
        : status.week
          ? t("Неделя", "Week") + " " + status.week + " / " + block.weeks
          : t("Начало блока", "Block starts")
    }}</strong>
    <small
      >{{ formatPlanDate(block.start) }} –
      {{ formatPlanDate(status.end) }}</small
    >
    <span class="track" aria-hidden="true"
      ><i
        v-for="n in block.weeks"
        :key="n"
        :class="{
          past: n < status.week || status.finished,
          current: n === status.week && !status.finished,
        }"
    /></span>
  </div>
</template>
<style scoped>
.period {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
  font: var(--type-label);
}
.track {
  display: flex;
  gap: 4px;
  width: 100%;
}
i {
  height: 6px;
  background: var(--border);
  flex: 1;
  border-radius: 8px;
}
.past {
  background: var(--text);
}
.current {
  background: var(--accent);
  box-shadow: var(--outline);
}
</style>
