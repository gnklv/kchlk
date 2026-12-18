<script setup lang="ts">
import { computed } from "vue";
import type { ExerciseId } from "../exercises/domain/movements";
import { useExerciseDemo } from "../exercises/presentation/useExerciseDemo";
import {
  cameraAt,
  exerciseViews,
} from "../exercises/presentation/exerciseViews";
import ContourFigure from "../exercises/illustration/ContourFigure.vue";
const props = defineProps<{ id: ExerciseId }>();
const { figure, trail } = useExerciseDemo(props.id);
trail.value = false;
const camera = computed(() =>
  cameraAt(props.id, exerciseViews[props.id].presets[0].azimuthDeg),
);
</script>
<template>
  <span class="thumb"><ContourFigure :figure :camera /><slot /></span>
</template>
<style scoped>
.thumb {
  position: relative;
  background: var(--panel);
  border-radius: 12px;
  display: grid;
  place-items: center;
  width: var(--thumb-width, 76px);
  height: var(--thumb-height, 74px);
  flex: none;
}
svg {
  width: 96%;
  height: calc(var(--thumb-height, 74px) - 6px);
}
</style>
