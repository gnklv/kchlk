<script setup lang="ts">
import { ref, computed, onScopeDispose } from "vue";
import { t } from "../preferences";
import { exercises } from "../exercises/presentation/exercises";
import UiField from "../ui/UiField.vue";
import UiButton from "../ui/UiButton.vue";
import UiIcon from "../ui/UiIcon.vue";
const weight = ref("60"),
  reps = ref("8");
const saved = ref(false);
const weightError = computed(() =>
  /^\d+([.,]\d+)?$/.test(weight.value) &&
  Number.isFinite(Number(weight.value.replace(",", ".")))
    ? ""
    : t("Например, 62,5", "Example: 62.5"),
);
const repsError = computed(() =>
  /^\d+$/.test(reps.value) &&
  Number.isSafeInteger(+reps.value) &&
  +reps.value > 0
    ? ""
    : t("Целое число от 1", "Whole number ≥ 1"),
);
const remaining = ref(75);
let timer: number | undefined;
let end = 0;
function stop() {
  window.clearInterval(timer);
  timer = undefined;
}
onScopeDispose(stop);
function tick() {
  remaining.value = Math.max(0, Math.ceil((end - Date.now()) / 1000));
  if (!remaining.value) stop();
}
function addTime() {
  end = Math.max(end, Date.now()) + 15000;
  tick();
  if (timer === undefined) timer = window.setInterval(tick, 250);
}
function submit() {
  if (weightError.value || repsError.value) return;
  saved.value = !saved.value;
  stop();
  remaining.value = 75;
  if (saved.value) {
    end = Date.now() + 75000;
    timer = window.setInterval(tick, 250);
  }
}
const time = computed(() =>
  [Math.floor(remaining.value / 60), remaining.value % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":"),
);
</script>
<template>
  <form @submit.prevent="submit">
    <div class="summary">
      <span>{{ t("Подход 02 / 04", "Set 02 / 04") }}</span><span
        >{{ t("Прошлый", "Previous") }}　60 × 8</span
      >
    </div>
    <h2>{{ t(...exercises.barbellBenchPress.name) }}</h2>
    <div class="fields">
      <UiField
        v-model="weight"
        mode="decimal"
        :label="t('Вес, кг', 'Weight, kg')"
        :error="weightError"
        :disabled="saved"
      />
      <UiField
        v-model="reps"
        mode="numeric"
        :label="t('Повторы', 'Reps')"
        :error="repsError"
        :disabled="saved"
      />
    </div>
    <div class="rest">
      <div>
        <span>{{ t("Отдых", "Rest") }}</span>
        <div class="clock">{{ time }}</div>
      </div>
      <UiButton v-if="saved" variant="ghost" icon="plus" @click="addTime">{{
        t("15 с", "15 s")
      }}</UiButton>
    </div>
    <div class="feedback" role="status">
      <template v-if="saved"
        ><UiIcon name="check" />{{
          remaining
            ? t("Подход выполнен", "Set complete")
            : t("Отдых закончен", "Rest complete")
        }}</template
      >
      <template v-else>{{
        t("Демо без записи в историю", "Demo only. No history is saved.")
      }}</template>
    </div>
    <UiButton
      type="submit"
      :variant="saved ? 'secondary' : 'primary'"
      :disabled="!!weightError || !!repsError"
      >{{
        saved
          ? t("Изменить подход", "Edit set")
          : t("Завершить подход", "Complete set")
      }}</UiButton
    >
  </form>
</template>
<style scoped>
form {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  min-width: 0;
}
.summary,
.rest,
.feedback {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  flex-wrap: wrap;
}
.summary,
.rest span,
.feedback {
  color: var(--muted);
  font: var(--type-label);
}
h2 {
  margin: 0;
  font: var(--type-heading);
}
.fields {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--space-3);
  align-items: start;
}
.rest {
  flex: 1;
  border-top: 1px solid var(--border);
  padding-top: var(--space-4);
}
.clock {
  font: italic 800 64px/1 var(--font-display);
}
.feedback {
  justify-content: start;
  min-height: 22px;
  font-weight: 400;
}
.feedback:has(svg) {
  color: var(--success);
}
</style>
