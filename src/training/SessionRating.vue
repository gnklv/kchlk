<script setup lang="ts">
import { computed } from "vue";
import { t } from "../preferences";
const props = defineProps<{
  kind: "readiness" | "exertion";
  value?: number;
  disabled?: boolean;
}>();
defineEmits<{ rate: [value: number | undefined] }>();
const before = computed(() => props.kind === "readiness");
const max = computed(() => (before.value ? 5 : 10));
</script>
<template>
  <fieldset class="rating" :disabled :data-rating="kind">
    <legend>
      {{
        before
          ? t("Как вы себя чувствуете?", "How do you feel before training?")
          : t(
              "Насколько тяжёлой была тренировка?",
              "How hard was the whole workout?",
            )
      }}
    </legend>
    <div class="scale">
      <button
        v-for="n in max"
        :key="n"
        type="button"
        class="pill"
        :aria-pressed="value === n"
        @click="$emit('rate', value === n ? undefined : n)"
      >
        {{ n }}
      </button>
    </div>
    <div class="anchors">
      <small>1 · {{ before ? t("Плохо", "Poor") : t("Легко", "Easy") }}</small
      ><small
        >{{
          before ? t("Отлично", "Excellent") : t("На пределе", "Max effort")
        }}
        · {{ max }}</small
      >
    </div>
    <small class="note">{{
      value === undefined
        ? t("Необязательно", "Optional")
        : t("Нажмите ещё раз, чтобы убрать оценку", "Tap again to clear")
    }}</small>
  </fieldset>
</template>
<style scoped>
.rating {
  padding: 0;
  margin: 12px 0;
  min-width: 0;
  border: 0;
}
legend {
  font: var(--type-label);
  padding: 0;
  margin-bottom: 10px;
}
.scale {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 6px;
}
.pill {
  min-height: 44px;
  padding: 0;
  font-size: 16px;
  border-radius: var(--radius);
  font-variant-numeric: tabular-nums;
}
.pill[aria-pressed="true"] {
  background: var(--accent);
  color: var(--on-accent);
}
.anchors {
  display: flex;
  justify-content: space-between;
  margin-top: 4px;
}
.note {
  display: block;
  margin-top: 4px;
}
@media (min-width: 560px) {
  [data-rating="exertion"] .scale {
    grid-template-columns: repeat(10, minmax(0, 1fr));
  }
}
</style>
