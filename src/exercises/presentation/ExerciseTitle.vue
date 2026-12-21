<script setup lang="ts">
import ExercisePicker from "../../catalog/ExercisePicker.vue";
import { t } from "../../preferences";
import { exerciseIds, type ExerciseId } from "../library";
import { exercises } from "./exercises";
import { watchEffect } from "vue";
const exerciseId = defineModel<ExerciseId>({ required: true });
watchEffect(() => {
  document.title =
    "KCHLK · " +
    t(...exercises[exerciseId.value].name) +
    (location.pathname.startsWith("/lab") ? t(" · Лаборатория", " · Lab") : "");
});
</script>
<template>
  <h1 class="exercise-title">
    <ExercisePicker
      variant="heading"
      :label="t('Упражнение', 'Exercise')"
      :options="exerciseIds"
      :value="exerciseId"
      @pick="exerciseId = $event"
    />
  </h1>
</template>
<style scoped>
.exercise-title {
  display: flex;
  max-width: 100%;
  width: fit-content;
}
</style>
