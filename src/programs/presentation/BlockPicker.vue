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
  <fieldset>
    <legend>
      {{
        renew
          ? t("Новый блок", "Next block")
          : t("Длительность блока", "Block length")
      }}
    </legend>
    <div class="choices">
      <button
        type="button"
        class="pill"
        :aria-pressed="weeks === undefined"
        @click="weeks = undefined"
      >
        {{
          renew ? t("Не продлевать", "No renewal") : t("Без блока", "No block")
        }}
      </button>
      <button
        v-for="n in blockLengths"
        type="button"
        :key="n"
        class="pill"
        :aria-pressed="weeks === n"
        @click="weeks = n"
      >
        {{ n }} {{ t("нед.", "wk") }}
      </button>
    </div>
    <div aria-live="polite">
      <template v-if="weeks">
        <BlockStatus :block="{ weeks, start: today }" :today />
        <small>{{
          t(
            "Блок начнётся сегодня. Даты тренировок выбираются отдельно.",
            "The block starts today. Choose workout dates separately.",
          )
        }}</small>
      </template>
      <small v-else-if="renew">{{
        t(
          "Следующий цикл не начнёт новый блок.",
          "The next cycle won’t start a new block.",
        )
      }}</small>
      <small v-else>{{
        t(
          "Без срока окончания. После каждого цикла можно пересмотреть нагрузку.",
          "No end date. Review your targets after each cycle.",
        )
      }}</small>
    </div>
  </fieldset>
</template>
<style scoped>
fieldset {
  container-type: inline-size;
  border: 0;
  min-width: 0;
  padding: 0;
  margin: 0;
}
legend {
  font: var(--type-label);
  padding: 0;
}
.choices {
  display: grid;
  grid-template-columns: auto repeat(3, 1fr);
  gap: 6px;
  margin: 8px 0;
}
.choices button {
  min-height: 44px;
  padding: 6px 9px;
  font-size: 0.875rem;
  white-space: normal;
}
small {
  display: block;
  margin-top: 8px;
}
@container (width < 21em) {
  .choices {
    grid-template-columns: 1fr 1fr;
  }
}
</style>
