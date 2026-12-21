<script setup lang="ts">
import { blockLengths, type BlockLength } from "../domain/trainingBlock";
import { t } from "../../preferences";
import BlockStatus from "./BlockStatus.vue";
import { useToday } from "./useToday";
const today = useToday();
defineProps<{ renew?: boolean }>();
const weeks = defineModel<BlockLength>();
</script>
<template>
  <details class="period">
    <summary>
      {{
        renew
          ? t("Начать новый блок", "Start another block")
          : t("Запланировать блок", "Plan a training block")
      }}
    </summary>
    <small>{{
      t(
        "Срок отсчитывается с сегодняшнего дня. После каждого цикла пересмотрите нагрузку. Даты тренировок выбираются отдельно.",
        "Starts today. Review targets after each cycle. Schedule workouts separately.",
      )
    }}</small>
    <div class="wrap">
      <button
        v-for="n in blockLengths"
        type="button"
        :key="n"
        class="pill"
        :aria-pressed="weeks === n"
        @click="weeks = weeks === n ? undefined : n"
      >
        {{ n }}
        {{ n === 4 ? t("недели", "weeks") : t("недель", "weeks") }}
      </button>
    </div>
  </details>
  <BlockStatus v-if="weeks" :block="{ weeks, start: today }" :today />
</template>
<style scoped>
summary {
  cursor: pointer;
  font: var(--type-label);
  padding: 10px 0;
}
.wrap {
  margin: 10px 0;
}
.period {
  border-top: 1px solid var(--border);
}
</style>
