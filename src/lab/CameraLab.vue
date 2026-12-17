<script setup lang="ts">
import { computed, ref } from "vue";
import {
  dumbbellBicepsCurlRepetition,
  getDumbbellBicepsCurlArm,
} from "../exercises/domain/dumbbellBicepsCurl";
import { useExercisePlayer } from "../exercises/presentation/useExercisePlayer";
import DumbbellBicepsCurlStudy from "./DumbbellBicepsCurlStudy.vue";
import "./lab.css";
import { getFigureProportions } from "./proportions";

const { movement, cycle, playing, speed, toggle, pause } = useExercisePlayer(
  dumbbellBicepsCurlRepetition,
);
const presets = [0, 45, 70, 90];
const angles = ref([...presets]);
const elevation = ref(0);
const selected = ref(2);
const woman = ref(true);
const trail = ref(true);
const muscle = ref(true);
const closeUp = ref(false);
const offset = computed(() => getFigureProportions(woman.value).shoulderOffset);
const arm = computed(() =>
  getDumbbellBicepsCurlArm(movement.value.progress, offset.value),
);
const path = computed(() =>
  Array.from(
    { length: 51 },
    (_, i) => getDumbbellBicepsCurlArm(i / 50, offset.value).grip,
  ),
);
const cameras = computed(() =>
  angles.value.map((azimuthDeg) => ({
    azimuthDeg,
    elevationDeg: elevation.value,
  })),
);
function reset() {
  angles.value = [...presets];
  elevation.value = 0;
  selected.value = 2;
}
</script>
<template>
  <header>
    <a href="/"
      ><svg
        width="29"
        height="29"
        viewBox="0 0 32 32"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M1 28 11 4H31L28 11H16L9 28ZM14 23 17 16H26L23 23Z" /></svg
      >Forma</a
    >
    <span>Лаборатория ракурсов</span>
    <a class="back" href="/">← К упражнению</a>
  </header>
  <main>
    <section class="intro">
      <h1>Сгибание руки с гантелью</h1>
      <div class="tools">
        <div class="pair">
          <button :aria-pressed="woman" @click="woman = true">Женщина</button>
          <button :aria-pressed="!woman" @click="woman = false">Мужчина</button>
        </div>
        <div class="pair" role="group" aria-label="Масштаб">
          <button :aria-pressed="!closeUp" @click="closeUp = false">
            Весь рост
          </button>
          <button :aria-pressed="closeUp" @click="closeUp = true">
            Крупно
          </button>
        </div>
        <button :aria-pressed="muscle" @click="muscle = !muscle">
          <i />Бицепс
        </button>
        <button :aria-pressed="trail" @click="trail = !trail">
          <i class="dash" />Траектория
        </button>
      </div>
    </section>
    <div
      class="stage"
      :class="{ focused: closeUp }"
      role="group"
      aria-label="Выберите ракурс для настройки"
    >
      <button
        v-for="(camera, i) in cameras"
        :key="i"
        :aria-pressed="selected === i"
        :aria-label="`Камера ${i + 1}, ${camera.azimuthDeg}°`"
        @click="selected = i"
      >
        <span class="angle">{{ camera.azimuthDeg }}°</span>
        <svg
          class="compass"
          width="42"
          height="30"
          viewBox="-22 -16 44 32"
          aria-hidden="true"
        >
          <ellipse
            rx="17"
            ry="10"
            stroke="currentColor"
            stroke-opacity=".45"
            fill="none"
          />
          <path
            :d="`M0 0L${-17 * Math.sin((camera.azimuthDeg * Math.PI) / 180)} ${10 * Math.cos((camera.azimuthDeg * Math.PI) / 180)}`"
            stroke="currentColor"
            stroke-width="2"
          />
          <circle
            :cx="-17 * Math.sin((camera.azimuthDeg * Math.PI) / 180)"
            :cy="10 * Math.cos((camera.azimuthDeg * Math.PI) / 180)"
            r="3"
            fill="currentColor"
          />
        </svg>
        <DumbbellBicepsCurlStudy
          class="figure"
          :camera
          :arm
          :woman
          :trail
          :closeUp
          :muscle
          :path
        />
      </button>
    </div>
    <div class="player">
      <button
        class="play"
        :aria-label="playing ? 'Пауза' : 'Воспроизвести'"
        @click="toggle"
      >
        <svg width="22" height="22" viewBox="0 0 20 20" fill="currentColor">
          <path
            :d="playing ? 'M4 2h4v16H4zM12 2h4v16h-4z' : 'M4 1 19 10 4 19Z'"
          />
        </svg>
      </button>
      <div class="phase">
        {{ movement.returning ? "Разгибание" : "Сгибание" }}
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
      <span class="value">{{ Math.round(cycle * 100) }}%</span>
      <button
        class="rate"
        aria-label="Скорость воспроизведения"
        @click="speed = speed === 1 ? 0.5 : 1"
      >
        {{ speed }}×
      </button>
    </div>
    <section class="settings">
      <div>
        <h2>Камера {{ selected + 1 }}</h2>
        <p>Выберите фигуру для настройки</p>
      </div>
      <label
        >Азимут <span class="value">{{ angles[selected] }}°</span>
        <input
          aria-label="Азимут"
          type="range"
          min="0"
          max="90"
          v-model.number="angles[selected]"
      /></label>
      <label
        >Подъём всех камер <span class="value">{{ elevation }}°</span>
        <input
          aria-label="Подъём всех камер"
          type="range"
          min="0"
          max="25"
          v-model.number="elevation"
      /></label>
      <button class="reset" @click="reset">↺ Сбросить ракурсы</button>
    </section>
  </main>
</template>
