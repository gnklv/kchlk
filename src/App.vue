<script setup lang="ts">
import "./style.css";
import { ref } from "vue";
import DumbbellBicepsCurlFigure from "./exercises/presentation/DumbbellBicepsCurlFigure.vue";
import { useExercisePlayer } from "./exercises/presentation/useExercisePlayer";
import { dumbbellBicepsCurlRepetition } from "./exercises/domain/dumbbellBicepsCurl";
const { movement, cycle, playing, speed, pause, toggle } = useExercisePlayer(
  dumbbellBicepsCurlRepetition,
);
const development = import.meta.env.DEV;
const front = ref(false);
const woman = ref(true);
const muscle = ref(true);
const trail = ref(true);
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
    >Forma <a v-if="development" href="/lab">Лаборатория ракурсов</a>
  </header>
  <main>
    <section>
      <small>Техника упражнения</small>
      <h1>Сгибание руки <br />с гантелью</h1>
      <div class="pair" role="group" aria-label="Ракурс">
        <button :aria-pressed="!front" @click="front = false">Сбоку</button
        ><button :aria-pressed="front" @click="front = true">Спереди</button>
      </div>
      <div class="pair" role="group" aria-label="Персонаж">
        <button :aria-pressed="woman" @click="woman = true">Женщина</button
        ><button :aria-pressed="!woman" @click="woman = false">Мужчина</button>
      </div>
      <div class="layers">
        <button :aria-pressed="muscle" @click="muscle = !muscle">
          <i />Бицепс
        </button>
        <button :aria-pressed="trail" @click="trail = !trail">
          <i />Траектория
        </button>
      </div>
    </section>
    <article>
      <DumbbellBicepsCurlFigure
        :progress="movement.progress"
        :front
        :woman
        :muscle
        :trail
      />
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
            {{ movement.returning ? "Разгибание" : "Сгибание" }}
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
