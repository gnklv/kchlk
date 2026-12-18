<script setup lang="ts">
import PreferencesMenu from "./PreferencesMenu.vue";
import { t } from "./preferences";
import MuscleRoles from "./exercises/presentation/MuscleRoles.vue";
import ExerciseTitle from "./exercises/presentation/ExerciseTitle.vue";
import "./style.css";
import {
  cameraAt,
  exerciseFromPath,
  exerciseViews,
} from "./exercises/presentation/exerciseViews";
import { useCameraDrag } from "./exercises/presentation/useCameraDrag";
import { computed, ref, watch } from "vue";
import ContourFigure from "./exercises/illustration/ContourFigure.vue";
import { useExerciseDemo } from "./exercises/presentation/useExerciseDemo";

const {
  cycle,
  playing,
  speed,
  toggle,
  pause,
  woman,
  trail,
  muscle,
  closeUp,
  exercise,
  exerciseId,
  figure,
  phase,
} = useExerciseDemo();
const development = import.meta.env.DEV;
const bench = computed(() => exerciseId.value === "barbellBenchPress");
exerciseId.value = exerciseFromPath(location.pathname) ?? exerciseId.value;
const setup = computed(() => exerciseViews[exerciseId.value]);
const views = computed(() => setup.value.presets);
const azimuth = ref(views.value[0].azimuthDeg);
watch(views, (next) => rotate(next[0].azimuthDeg));
const drag = useCameraDrag(180);
const view = computed(() => cameraAt(exerciseId.value, azimuth.value));
function rotate(angle: number) {
  azimuth.value = angle;
}
</script>
<template>
  <header>
    <svg
      width="32"
      height="32"
      viewBox="0 0 32 32"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M1 28 11 4H31L28 11H16L9 28ZM14 23 17 16H26L23 23Z" /></svg
    >Forma
    <div class="actions">
      <a v-if="development" :href="setup.labHref">{{
        t("Лаборатория ракурсов", "Camera lab")
      }}</a
      ><PreferencesMenu />
    </div>
  </header>
  <main>
    <section>
      <small>{{
        setup.preliminary
          ? t("Предварительная демонстрация", "Preview")
          : t("Техника упражнения", "Exercise technique")
      }}</small>
      <ExerciseTitle v-model="exerciseId" />

      <div
        class="pair views"
        role="group"
        :aria-label="t('Ракурс', 'Camera angle')"
      >
        <button
          v-for="camera in views"
          :key="camera.azimuthDeg"
          :aria-pressed="azimuth === camera.azimuthDeg"
          @click="rotate(camera.azimuthDeg)"
        >
          {{ camera.label }}
        </button>
      </div>
      <div class="pair" role="group" :aria-label="t('Персонаж', 'Model')">
        <button :aria-pressed="!woman" @click="woman = false">
          {{ t("Мужчина", "Male") }}
        </button>
        <button :aria-pressed="woman" @click="woman = true">
          {{ t("Женщина", "Female") }}
        </button>
      </div>
      <div class="pair" role="group" :aria-label="t('Масштаб', 'Zoom')">
        <button :aria-pressed="!closeUp" @click="closeUp = false">
          {{ t("Весь рост", "Full body") }}
        </button>
        <button :aria-pressed="closeUp" @click="closeUp = true">
          {{ t("Крупно", "Close-up") }}
        </button>
      </div>
      <div class="layers">
        <button :aria-pressed="muscle" @click="muscle = !muscle">
          <i />{{ exercise.muscles }}
        </button>
        <button :aria-pressed="trail" @click="trail = !trail">
          <i />{{ t("Траектория", "Path") }}
        </button>
      </div>
      <MuscleRoles :roles="exercise.roles" :bench />
    </section>
    <article>
      <div
        class="viewport"
        @pointerdown="drag.start($event, azimuth)"
        @pointermove="drag.move($event, rotate)"
        @lostpointercapture="drag.finish"
      >
        <ContourFigure
          :figure
          :camera="view"
          :description="`${exercise.name}, ${view.label.toLowerCase()}${closeUp ? t(', крупно', ', close-up') : ''}`"
        />
      </div>
      <label class="rotation"
        ><span>{{ t("Поворот", "Rotation") }}</span
        ><input
          type="range"
          min="0"
          max="180"
          :aria-label="t('Поворот', 'Rotation')"
          v-model.number="azimuth"
        /><span>{{ azimuth }}°</span></label
      >
      <footer>
        <button
          class="play"
          :aria-label="
            playing ? t('Пауза', 'Pause') : t('Воспроизвести', 'Play')
          "
          @click="toggle"
        >
          <svg width="20" height="20" fill="currentColor" aria-hidden="true">
            <path
              :d="playing ? 'M4 2h4v16H4zM12 2h4v16h-4z' : 'M4 1 19 10 4 19Z'"
            />
          </svg>
        </button>
        <div class="progress">
          <div>
            {{ phase }}
            <output>{{ Math.round(cycle * 100) }}%</output>
          </div>
          <input
            :aria-label="t('Ход повторения', 'Rep progress')"
            type="range"
            min="0"
            max="1"
            step=".001"
            v-model.number="cycle"
            @pointerdown="pause"
            @input="pause"
          />
        </div>
        <button
          class="rate"
          :aria-label="t('Скорость воспроизведения', 'Playback speed')"
          @click="speed = speed === 1 ? 0.5 : 1"
        >
          {{ speed }}×
        </button>
      </footer>
    </article>
  </main>
</template>

<style scoped>
.actions {
  margin-left: auto;
  display: flex;
  align-items: center;
  gap: clamp(8px, 3vw, 20px);
}
header a {
  text-align: right;
  color: inherit;
  font: 600 clamp(12px, 3.5vw, 14px) Arial;
  letter-spacing: 0;
}
</style>
