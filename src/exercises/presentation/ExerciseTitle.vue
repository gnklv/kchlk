<script setup lang="ts">
import { t } from "../../preferences";
import { exerciseIds, type ExerciseId } from "../domain/movements";
import { exercises } from "./exercises";
import { watchEffect } from "vue";
const exerciseId = defineModel<ExerciseId>({ required: true });
watchEffect(() => {
  document.title =
    "Forma · " +
    t(...exercises[exerciseId.value].name) +
    (location.pathname.startsWith("/lab") ? t(" · Лаборатория", " · Lab") : "");
});
</script>
<template>
  <h1 class="exercise-title">
    <span>{{ t(...exercises[exerciseId].name) }}</span><svg
      width="20"
      height="20"
      viewBox="0 0 20 20"
      aria-hidden="true"
    >
      <path
        d="M4 7l6 6 6-6"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      />
    </svg>
    <select v-model="exerciseId" :aria-label="t('Упражнение', 'Exercise')">
      <option v-for="id in exerciseIds" :key="id" :value="id">
        {{ t(...exercises[id].name) }}
      </option>
    </select>
  </h1>
</template>
<style scoped>
.exercise-title {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  width: fit-content;
  max-width: 100%;
  padding-right: 10px;
}
.exercise-title svg {
  flex: none;
}
.exercise-title select {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  cursor: pointer;
  font: 16px Arial;
}
.exercise-title:focus-within {
  outline: 2px solid currentColor;
  outline-offset: 4px;
}
</style>
