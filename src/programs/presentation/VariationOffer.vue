<script setup lang="ts">
import { computed } from "vue";
import { t } from "../../preferences";
import { title } from "../../catalog/catalog";
import { manifests } from "../../exercises/library";
import { label } from "../../profile/labels";
import { supportNames } from "./supportNames";
import { formatPlanDate } from "./formatPlanDate";
import type { Variation } from "../domain/variation";

const props = defineProps<{ change: Variation; disabled: boolean }>();
const enabled = defineModel<boolean>({ required: true });
const setup = computed(() => {
  const m = manifests[props.change.to];
  return [label(m.gear), ...m.supports.map((s) => supportNames.value[s])].join(
    " · ",
  );
});
</script>
<template>
  <aside class="variation">
    <b
      >{{ t("Вариант замены", "Optional variation") }} · {{ t("День", "Day") }}
      {{ change.day + 1 }}</b
    >
    <small>{{
      change.trigger === "plateau"
        ? t(
            "Четыре одинаковых результата подряд.",
            "Four matching results in a row.",
          )
        : change.trigger === "block"
          ? t(
              "Блок завершён. Можно обновить одно упражнение.",
              "Block complete. You can change one exercise.",
            )
          : t(
              "В двух последних тренировках результат совпал.",
              "Your last two results for this exercise match.",
            )
    }}</small>
    <p>
      {{ title(change.from) }} <span aria-hidden="true">→</span>
      <strong>{{ title(change.to) }}</strong>
    </p>
    <small
      >{{
        change.favorite
          ? t("В избранном", "Favorite")
          : change.familiar
            ? t("Знакомое упражнение", "Familiar exercise")
            : t("Вариант с теми же основными мышцами", "Same primary muscles")
      }}<template v-if="change.last">
        · {{ t("Последний раз", "Last logged") }}
        {{ formatPlanDate(change.last) }}</template
      ></small
    >
    <small>{{ setup }}</small>
    <small>{{
      t(
        "Подходы, повторы и отдых сохранятся. Подберите вес для этого варианта отдельно.",
        "Sets, reps and rest stay the same. Choose the load separately for this variation.",
      )
    }}</small>
    <label
      ><input type="checkbox" v-model="enabled" :disabled />{{
        t("Заменить в программе", "Replace in program")
      }}</label
    >
  </aside>
</template>
<style scoped>
.variation {
  padding: 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius);
  background: var(--panel);
}
b,
label {
  font: var(--type-label);
}
p {
  margin: 12px 0;
  line-height: 1.45;
}
small {
  display: block;
  margin-top: 6px;
  color: var(--muted);
}
label {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  cursor: pointer;
  margin-top: 8px;
  padding: 6px 10px;
  background: var(--bg);
  border-radius: 10px;
}
label:has(:checked) {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
input {
  width: 20px;
  height: 20px;
  flex: none;
}
</style>
