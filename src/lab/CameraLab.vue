<script setup lang="ts">
import ExerciseTitle from "../exercises/presentation/ExerciseTitle.vue";
import { computed, ref } from "vue";
import { useExerciseDemo } from "../exercises/presentation/useExerciseDemo";
import BarbellSquatFigure from "../exercises/presentation/BarbellSquatFigure.vue";
import DumbbellBicepsCurlFigure from "../exercises/presentation/DumbbellBicepsCurlFigure.vue";
import "./lab.css";
import { useInspection } from "./useInspection";
import InspectionPanel from "./InspectionPanel.vue";
import SkeletonLayer from "./SkeletonLayer.vue";
import ContourFigure from "./illustration/ContourFigure.vue";
import ProportionsLab from "./ProportionsLab.vue";
import DynamicsPanel from "./DynamicsPanel.vue";
import { getSquatDynamics } from "../exercises/domain/squatDynamics";
import { getFigureProportions } from "../exercises/domain/proportions";
import { getBicepsDynamics } from "../exercises/domain/bicepsDynamics";
const params = new URLSearchParams(location.search);
const proportions = params.has("proportions");
const dynamicsMode = ref(params.has("dynamics"));
const squat = params.has("squat");
const biceps = !squat && (params.has("biceps") || dynamicsMode.value);
const comparing = ref(squat || biceps || params.has("compare"));
const deep = ref(false);
const demo = useExerciseDemo();
const { inspecting, current, checks, frame, frameCount, strip, seek } =
  useInspection(demo);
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
} = demo;
import { useCameraDrag } from "../exercises/presentation/useCameraDrag";
const drag = useCameraDrag(180);
const dynamics = computed(() => {
  const f = figure.value;
  if (!comparing.value || !dynamicsMode.value) return;
  const returning = demo.movement.value.returning;
  return "pose" in f
    ? getSquatDynamics(f.pose, returning, getFigureProportions(f.woman))
    : getBicepsDynamics(f.arm, returning);
});
function selectFrame(position: number) {
  pause();
  cycle.value = position;
}
function panelTitle(index: number, angle: number) {
  if (dynamics.value) return index === 0 ? "Текущий" : "Динамика";
  if (index === 1) return "2.5D";
  return angle > 90 ? "Без подсветки" : "Исходный";
}
const plainFigure = computed(() => ({ ...figure.value, muscle: false }));
const presets = [0, 45, 70, 90];
const angles = ref(
  comparing.value
    ? [0, 45, dynamicsMode.value ? 70 : biceps ? 45 : squat ? 70 : 20, 90]
    : [...presets],
);
const elevation = ref(0);
const selected = ref(2);
const cameras = computed(() =>
  angles.value.map((azimuthDeg) => ({
    azimuthDeg,
    elevationDeg: elevation.value,
  })),
);
const panels = computed(() =>
  comparing.value
    ? [cameras.value[selected.value]!, cameras.value[selected.value]!]
    : cameras.value,
);
function openProportions() {
  location.search = woman.value ? "?proportions&woman" : "?proportions";
}
if (proportions || biceps || squat) woman.value = params.has("woman");
if (biceps || squat) {
  if (biceps) exerciseId.value = "dumbbellBicepsCurl";
  closeUp.value = true;
  trail.value = false;
}
function select(index: number) {
  if (!comparing.value) selected.value = index;
}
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
    <div
      v-if="!proportions"
      class="pair modes"
      role="group"
      aria-label="Режим лаборатории"
    >
      <button :aria-pressed="!inspecting" @click="inspecting = false">
        Просмотр
      </button>
      <button :aria-pressed="inspecting" @click="inspecting = true">
        Проверка
      </button>
    </div>
    <a class="back" href="/">← К упражнению</a>
  </header>
  <ProportionsLab v-if="proportions" v-model:woman="woman" />
  <main v-else>
    <section class="intro">
      <ExerciseTitle v-model="exerciseId" />

      <div class="tools">
        <div class="pair">
          <button :aria-pressed="!woman" @click="woman = false">Мужчина</button>
          <button :aria-pressed="woman" @click="woman = true">Женщина</button>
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
          <i />{{ exercise.muscles }}
        </button>
        <button :aria-pressed="trail" @click="trail = !trail">
          <i class="dash" />Траектория
        </button>
      </div>
    </section>
    <div class="layout-switch">
      <div class="pair" role="group" aria-label="Вид лаборатории">
        <button :aria-pressed="!comparing" @click="comparing = false">
          Ракурсы
        </button>
        <button
          :aria-pressed="comparing && !dynamics"
          @click="
            comparing = true;
            dynamicsMode = false;
          "
        >
          Сравнить
        </button>
        <button
          :aria-pressed="!!dynamics"
          @click="
            comparing = true;
            dynamicsMode = true;
          "
        >
          Динамика
        </button>
        <button @click="openProportions">Пропорции</button>
      </div>
      <div
        v-if="comparing"
        class="quick-views"
        role="group"
        aria-label="Общий ракурс"
      >
        <button
          v-for="angle in [0, 20, 45, 70, 90, 135, 180]"
          :key="angle"
          :aria-pressed="angles[selected] === angle"
          @click="angles[selected] = angle"
        >
          {{ angle }}°
        </button>
      </div>
    </div>
    <div
      class="stage"
      :class="{ focused: closeUp, inspecting, comparing }"
      role="group"
      :aria-label="
        comparing ? 'Сравнение контуров' : 'Выберите ракурс для настройки'
      "
    >
      <button
        v-for="(camera, i) in panels"
        :key="i"
        :aria-pressed="comparing ? undefined : selected === i"
        :aria-label="
          comparing
            ? panelTitle(i, camera.azimuthDeg) + ', ' + camera.azimuthDeg + '°'
            : `Камера ${i + 1}, ${camera.azimuthDeg}°`
        "
        @click="select(i)"
        @pointerdown="drag.start($event, camera.azimuthDeg)"
        @pointermove="
          drag.move($event, (angle) => {
            select(i);
            angles[selected] = angle;
          })
        "
        @lostpointercapture="drag.finish"
      >
        <span class="angle"
          ><template v-if="comparing"
            >{{ panelTitle(i, camera.azimuthDeg) }}
            <small>· {{ camera.azimuthDeg }}°</small></template
          ><template v-else>{{ camera.azimuthDeg }}°</template></span
        >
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
        <span v-if="inspecting && !current" class="figure"
          >Поза недостижима</span
        >
        <ContourFigure
          v-else-if="
            dynamics || (comparing && i === 1) || camera.azimuthDeg > 90
          "
          class="figure"
          :deep
          :dynamics="i === 1 ? dynamics : undefined"
          :figure="!dynamics && comparing && i === 0 ? plainFigure : figure"
          :camera
          ><SkeletonLayer v-if="inspecting && current" :pose="current" :camera
        /></ContourFigure>
        <BarbellSquatFigure
          v-else-if="'pose' in figure"
          v-bind="figure"
          class="figure"
          :camera
          ><SkeletonLayer v-if="inspecting && current" :pose="current" :camera
        /></BarbellSquatFigure>
        <DumbbellBicepsCurlFigure v-else v-bind="figure" class="figure" :camera
          ><SkeletonLayer v-if="inspecting && current" :pose="current" :camera
        /></DumbbellBicepsCurlFigure>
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
        {{ phase }}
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
    <DynamicsPanel
      v-if="dynamics && !inspecting"
      :state="dynamics"
      :cycle
      @seek="selectFrame"
    />
    <section
      class="anatomy"
      v-if="
        comparing &&
        muscle &&
        !inspecting &&
        (!dynamics || ('pose' in figure && angles[selected]! < 110))
      "
    >
      <template v-if="'pose' in figure">
        <template v-if="angles[selected]! < 110">
          <div>
            <strong>Квадрицепс · 4 головки</strong>
            <p>
              {{
                deep
                  ? "Под прямой мышцей видна промежуточная широкая."
                  : "В центре прямая мышца, по бокам — медиальная и латеральная широкие."
              }}
            </p>
          </div>
          <div class="pair" role="group" aria-label="Слой квадрицепса">
            <button :aria-pressed="!deep" @click="deep = false">
              Поверхность
            </button>
            <button :aria-pressed="deep" @click="deep = true">
              Глубокий слой
            </button>
          </div>
        </template>
        <div v-else>
          <strong>Большая ягодичная мышца</strong>
          <p>Волокна идут от таза вниз и наружу к бедру.</p>
        </div>
      </template>
      <div v-else>
        <strong>Бицепс · 2 головки</strong>
        <p>
          {{
            angles[selected]! >= 110
              ? "Поверните модель к 0°, чтобы увидеть обе головки."
              : "Длинная головка снаружи, короткая — ближе к корпусу."
          }}
        </p>
      </div>
    </section>
    <InspectionPanel
      v-if="inspecting"
      :pose="current"
      :camera="cameras[selected]!"
      :strip
      :checks
      :frame
      :frame-count="frameCount"
      @seek="seek"
    />
    <section class="settings">
      <div>
        <h2 v-if="comparing">Общая камера</h2>
        <h2 v-else>Камера {{ selected + 1 }}</h2>
        <p>
          {{
            comparing
              ? "Потяните за любую фигуру"
              : "Выберите фигуру для настройки"
          }}
        </p>
      </div>
      <label
        >Азимут <span class="value">{{ angles[selected] }}°</span>
        <input
          aria-label="Азимут"
          type="range"
          min="0"
          max="180"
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
