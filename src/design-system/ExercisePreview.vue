<script setup lang="ts">
import { computed, ref } from "vue";
import { t } from "../preferences";
import ContourFigure from "../exercises/illustration/ContourFigure.vue";
import { useExerciseDemo } from "../exercises/presentation/useExerciseDemo";
import {
  cameraAt,
  exerciseViews,
} from "../exercises/presentation/exerciseViews";
import UiSegments from "../ui/UiSegments.vue";
import UiIcon from "../ui/UiIcon.vue";
const { exerciseId, exercise, figure, playing, cycle, toggle, pause, speed } =
  useExerciseDemo();
exerciseId.value = "barbellBenchPress";
const angle = ref(135);
const camera = computed(() => cameraAt(exerciseId.value, angle.value));
const angles = computed(() =>
  exerciseViews.barbellBenchPress.presets
    .slice(0, 3)
    .map((p) => ({ value: p.azimuthDeg, label: p.label })),
);
</script>
<template>
  <div class="demo">
    <div class="stage">
      <span>{{ angle }}°</span>
      <ContourFigure
        :figure
        :camera
        :description="exercise.name + ', ' + camera.label"
      />
      <div class="transport">
        <button
          class="play"
          type="button"
          @click="toggle"
          :aria-label="
            playing ? t('Пауза', 'Pause') : t('Воспроизвести', 'Play')
          "
        >
          <UiIcon :name="playing ? 'pause' : 'play'" filled />
        </button>
        <input
          type="range"
          min="0"
          max="1"
          step=".001"
          :aria-label="t('Ход повторения', 'Rep progress')"
          v-model.number="cycle"
          @input="pause"
        />
        <button
          type="button"
          @click="speed = speed === 1 ? 0.5 : 1"
          :aria-label="t('Скорость', 'Speed') + ' ' + speed + '×'"
        >
          {{ speed }}×
        </button>
      </div>
    </div>
    <UiSegments
      :label="t('Ракурс', 'Camera angle')"
      :options="angles"
      v-model="angle"
    />
  </div>
</template>
<style scoped>
.demo {
  display: grid;
  gap: var(--space-3);
}
.stage {
  position: relative;
  padding: var(--space-4);
  background: var(--panel);
  border-radius: 18px;
}
.stage > span {
  position: absolute;
  font: var(--type-label);
}
.stage > svg {
  display: block;
  width: 100%;
  height: clamp(215px, 25vw, 300px);
}
.transport {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}
input {
  min-width: 0;
  flex: 1;
  accent-color: var(--indicator);
  height: var(--touch);
  cursor: pointer;
}
button {
  cursor: pointer;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 50%;
  background: var(--bg);
  color: var(--text);
  font: var(--type-label);
  width: var(--touch);
  height: var(--touch);
}
.play {
  background: var(--accent);
  color: var(--on-accent);
  box-shadow: var(--outline);
}
</style>
