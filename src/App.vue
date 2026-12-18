<script setup lang="ts">
import MuscleRoles from "./exercises/presentation/MuscleRoles.vue";
import ExerciseTitle from "./exercises/presentation/ExerciseTitle.vue";
import "./style.css";
import { lateralRaiseElevation } from "./exercises/presentation/framing";
import { benchElevation } from "./exercises/presentation/benchCamera";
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
  dynamics,
  phase,
} = useExerciseDemo();
const development = import.meta.env.DEV;
const bench = computed(() => exerciseId.value === "barbellBenchPress");
const deadlift = computed(
  () => exerciseId.value === "conventionalBarbellDeadlift",
);
const raise = computed(() => exerciseId.value === "dumbbellLateralRaise");
if (location.pathname === "/lateral-raise")
  exerciseId.value = "dumbbellLateralRaise";
const pulldown = computed(() => exerciseId.value === "latPulldown");
if (location.pathname === "/pulldown") exerciseId.value = "latPulldown";
if (location.pathname === "/deadlift")
  exerciseId.value = "conventionalBarbellDeadlift";
if (location.pathname === "/bench") exerciseId.value = "barbellBenchPress";
const views = computed(() =>
  bench.value
    ? [
        { label: "Под углом", azimuthDeg: 135 },
        { label: "Сбоку", azimuthDeg: 90 },
        { label: "Сверху", azimuthDeg: 0 },
        { label: "От головы", azimuthDeg: 180 },
      ]
    : deadlift.value || pulldown.value
      ? [
          { label: "Под углом", azimuthDeg: pulldown.value ? 165 : 140 },
          { label: "Сбоку", azimuthDeg: 90 },
          { label: "Спереди", azimuthDeg: 0 },
          { label: "Со спины", azimuthDeg: 180 },
        ]
      : [
          { label: "Под углом", azimuthDeg: raise.value ? 20 : 70 },
          { label: "Сбоку", azimuthDeg: 90 },
          { label: "Спереди", azimuthDeg: 0 },
          { label: "Сзади", azimuthDeg: 180 },
        ],
);
const azimuth = ref(views.value[0]!.azimuthDeg);
watch(views, (next) => rotate(next[0]!.azimuthDeg));
const drag = useCameraDrag(180);
const view = computed(() => ({
  azimuthDeg: azimuth.value,
  elevationDeg: bench.value
    ? benchElevation(azimuth.value)
    : raise.value
      ? lateralRaiseElevation(azimuth.value)
      : deadlift.value || pulldown.value
        ? 9 * Math.abs(Math.cos((azimuth.value * Math.PI) / 180))
        : exerciseId.value === "barbellSquat"
          ? 12 * Math.max(0, 1 - azimuth.value / 45)
          : 0,
  label:
    views.value.find((v) => v.azimuthDeg === azimuth.value)?.label ??
    azimuth.value + "°",
}));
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
    <a
      v-if="development"
      :href="
        raise
          ? '/lab?lateral-raise'
          : pulldown
            ? '/lab?pulldown'
            : deadlift
              ? '/lab?deadlift'
              : '/lab'
      "
      >Лаборатория ракурсов</a
    >
  </header>
  <main>
    <section>
      <small>{{
        bench || deadlift || pulldown || raise
          ? "Предварительная демонстрация"
          : "Техника упражнения"
      }}</small>
      <ExerciseTitle v-model="exerciseId" />

      <div class="pair views" role="group" aria-label="Ракурс">
        <button
          v-for="camera in views"
          :key="camera.label"
          :aria-pressed="view.label === camera.label"
          @click="rotate(camera.azimuthDeg)"
        >
          {{ camera.label }}
        </button>
      </div>
      <div class="pair" role="group" aria-label="Персонаж">
        <button :aria-pressed="!woman" @click="woman = false">Мужчина</button>
        <button :aria-pressed="woman" @click="woman = true">Женщина</button>
      </div>
      <div class="pair" role="group" aria-label="Масштаб">
        <button :aria-pressed="!closeUp" @click="closeUp = false">
          Весь рост
        </button>
        <button :aria-pressed="closeUp" @click="closeUp = true">Крупно</button>
      </div>
      <div class="layers">
        <button :aria-pressed="muscle" @click="muscle = !muscle">
          <i />{{ exercise.muscles }}
        </button>
        <button :aria-pressed="trail" @click="trail = !trail">
          <i />Траектория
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
          :dynamics
          :camera="view"
          :description="`${exercise.name}, ${view.label.toLowerCase()}${closeUp ? ', крупно' : ''}`"
        />
      </div>
      <label class="rotation"
        ><span>Поворот</span
        ><input
          type="range"
          min="0"
          max="180"
          aria-label="Поворот"
          v-model.number="azimuth"
        /><span>{{ azimuth }}°</span></label
      >
      <footer>
        <button
          class="play"
          :aria-label="playing ? 'Пауза' : 'Воспроизвести'"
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
            aria-label="Ход повторения"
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
          aria-label="Скорость воспроизведения"
          @click="speed = speed === 1 ? 0.5 : 1"
        >
          {{ speed }}×
        </button>
      </footer>
    </article>
  </main>
</template>

<style scoped>
header a {
  margin-left: auto;
  color: inherit;
  font: 600 14px Arial;
  letter-spacing: 0;
}
</style>
