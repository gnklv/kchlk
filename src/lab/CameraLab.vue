<script setup lang="ts">
import { deadliftFrames } from "./deadliftFrames";
import MuscleRoles from "../exercises/presentation/MuscleRoles.vue";
import ExerciseTitle from "../exercises/presentation/ExerciseTitle.vue";
import { computed, ref, watch } from "vue";
import { useExerciseDemo } from "../exercises/presentation/useExerciseDemo";
import { useCameraDrag } from "../exercises/presentation/useCameraDrag";
import "./lab.css";
import { useInspection } from "./useInspection";
import InspectionPanel from "./InspectionPanel.vue";
import SkeletonLayer from "./SkeletonLayer.vue";
import ContourFigure from "../exercises/illustration/ContourFigure.vue";
import ProportionsLab from "./ProportionsLab.vue";
import DynamicsPanel from "./DynamicsPanel.vue";
const params = new URLSearchParams(location.search);
const proportions = params.has("proportions");
const biceps =
  !params.has("lateral-raise") &&
  !params.has("pulldown") &&
  !params.has("deadlift") &&
  !params.has("bench") &&
  !params.has("squat") &&
  (params.has("biceps") || params.has("dynamics"));
const single = ref(
  params.has("lateral-raise") ||
    params.has("pulldown") ||
    params.has("deadlift") ||
    biceps ||
    params.has("squat") ||
    params.has("bench"),
);
const deep = ref(false);
const plates = ref(true);
const deepTriceps = ref(false);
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
  dynamics,
  phase,
} = demo;
const drag = useCameraDrag(180);
function selectFrame(position: number) {
  pause();
  cycle.value = position;
}
const presets = [0, 45, 70, 90];
const angles = ref([...presets]);
const bench = computed(() => exerciseId.value === "barbellBenchPress");
const raise = computed(() => exerciseId.value === "dumbbellLateralRaise");
const pulldown = computed(() => exerciseId.value === "latPulldown");
const deadlift = computed(
  () => exerciseId.value === "conventionalBarbellDeadlift",
);
const landmarks = computed(() =>
  deadlift.value ? deadliftFrames(woman.value) : [],
);
const elevation = ref(0);
watch(
  [bench, deadlift, pulldown, raise],
  () => {
    deep.value = false;
    reset();
  },
  { flush: "sync" },
);
const selected = ref(2);
const cameras = computed(() =>
  angles.value.map((azimuthDeg) => ({
    azimuthDeg,
    elevationDeg: elevation.value,
  })),
);
const panels = computed(() =>
  single.value ? [cameras.value[selected.value]!] : cameras.value,
);
function openProportions() {
  location.search = woman.value ? "?proportions&woman" : "?proportions";
}
woman.value = params.has("woman");
if (single.value) {
  if (params.has("lateral-raise")) exerciseId.value = "dumbbellLateralRaise";
  if (params.has("pulldown")) exerciseId.value = "latPulldown";
  if (params.has("deadlift")) exerciseId.value = "conventionalBarbellDeadlift";
  if (params.has("bench")) exerciseId.value = "barbellBenchPress";
  if (biceps) exerciseId.value = "dumbbellBicepsCurl";
  if (bench.value && params.has("triceps")) {
    angles.value[selected.value] = 105;
    elevation.value = -50;
  }
  closeUp.value = !deadlift.value && !pulldown.value && !raise.value;
  trail.value = false;
}
function select(index: number) {
  if (!single.value) selected.value = index;
}
function reset() {
  angles.value = raise.value
    ? [0, 90, 20, 180]
    : pulldown.value
      ? [0, 90, 165, 180]
      : deadlift.value
        ? [0, 90, 140, 180]
        : bench.value
          ? [0, 45, 135, 90]
          : [...presets];
  elevation.value = raise.value
    ? 11
    : bench.value
      ? 12
      : pulldown.value
        ? 7
        : deadlift.value
          ? 5
          : 0;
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

      <div class="tools" :class="{ deadlift }">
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
        <button
          v-if="deadlift"
          :aria-pressed="plates"
          @click="plates = !plates"
        >
          <i class="dash" />Диски
        </button>
        <button :aria-pressed="trail" @click="trail = !trail">
          <i class="dash" />Траектория
        </button>
      </div>
    </section>
    <div class="layout-switch">
      <div class="pair" role="group" aria-label="Вид лаборатории">
        <button :aria-pressed="!single" @click="single = false">Ракурсы</button>
        <button :aria-pressed="single" @click="single = true">Динамика</button>
        <button @click="openProportions">Пропорции</button>
      </div>
      <div
        v-if="single && !bench"
        class="quick-views"
        role="group"
        aria-label="Ракурс"
      >
        <button
          v-for="angle in pulldown
            ? [0, 45, 90, 120, 145, 165, 180]
            : deadlift
              ? [0, 35, 55, 90, 115, 140, 180]
              : [0, 20, 45, 70, 90, 135, 180]"
          :key="angle"
          :aria-pressed="angles[selected] === angle"
          @click="angles[selected] = angle"
        >
          {{ angle }}°
        </button>
      </div>
    </div>
    <div
      v-if="bench"
      class="quick-views bench-views"
      role="group"
      aria-label="Ракурсы жима"
    >
      <button
        v-for="v in [
          { label: 'Сверху', a: 0, e: 90 },
          { label: 'Под углом', a: 135, e: 12 },
          { label: 'Сбоку', a: 90, e: 0 },
        ]"
        :key="v.label"
        :aria-pressed="angles[selected] === v.a && elevation === v.e"
        @click="
          angles[selected] = v.a;
          elevation = v.e;
        "
      >
        {{ v.label }}
      </button>
      <button v-if="single" @click="selectFrame(0)">Вверху</button
      ><button
        v-if="single"
        @click="selectFrame(exercise.repetition.turnaround)"
      >
        Внизу
      </button>
    </div>
    <div
      class="stage"
      :class="{ focused: closeUp, inspecting, single }"
      role="group"
      :aria-label="single ? 'Ракурс' : 'Выберите ракурс для настройки'"
    >
      <button
        v-for="(camera, i) in panels"
        :key="i"
        :aria-pressed="single ? undefined : selected === i"
        :aria-label="
          single
            ? 'Поворот, ' + camera.azimuthDeg + '°'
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
        <span v-if="inspecting && !current" class="figure"
          >Поза недостижима</span
        >
        <ContourFigure
          v-else
          class="figure"
          :hide-plates="deadlift && !plates"
          :deep="bench ? deepTriceps : deep"
          :dynamics
          :figure
          :camera
        >
          <SkeletonLayer v-if="inspecting && current" :pose="current" :camera />
        </ContourFigure>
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
    <div
      v-if="deadlift && single && !inspecting"
      class="pair deadlift-frames"
      role="group"
      aria-label="Точки повторения"
    >
      <button
        v-for="mark in landmarks"
        :key="mark.label"
        :aria-pressed="
          Math.abs(mark.cycle - cycle) < 0.001 ||
          (cycle === 1 && mark.cycle === 0)
        "
        @click="selectFrame(mark.cycle)"
      >
        {{ mark.label }}
      </button>
    </div>
    <DynamicsPanel
      v-if="single && !inspecting && dynamics"
      :state="dynamics"
      :cycle
      @seek="selectFrame"
    />
    <section class="anatomy" v-if="single && muscle && !inspecting">
      <template v-if="'bench' in figure">
        <div>
          <strong>Трицепс · 3 головки</strong>
          <p>
            {{
              deepTriceps
                ? "Медиальная головка под длинной и латеральной."
                : "Длинная и латеральная головки идут к локтю по задней стороне руки."
            }}
          </p>
        </div>
        <div class="pair" role="group" aria-label="Слой трицепса">
          <button
            :aria-pressed="angles[selected] === 105 && elevation === -50"
            @click="
              angles[selected] = 105;
              elevation = -50;
            "
          >
            Вид снизу
          </button>
          <button :aria-pressed="!deepTriceps" @click="deepTriceps = false">
            Поверхность
          </button>
          <button :aria-pressed="deepTriceps" @click="deepTriceps = true">
            Глубокий слой
          </button>
        </div>
      </template>
      <template v-else-if="'raise' in figure">
        <div>
          <strong>Средняя часть дельтовидной мышцы</strong>
          <p>
            Спереди сравните высоту локтей. Сбоку видно, как руки движутся чуть
            впереди корпуса. Дуга показывает путь правой гантели.
          </p>
        </div>
      </template>
      <template v-else-if="'pulldown' in figure">
        <div>
          <strong>Широчайшие мышцы спины</strong>
          <p>
            Сзади видно движение плеч и локтей. Сбоку проследите путь рукояти
            перед лицом к верхней части груди.
          </p>
        </div>
      </template>
      <template v-else-if="'deadlift' in figure">
        <div>
          <strong>{{
            angles[selected]! >= 110
              ? "Ягодицы · задняя поверхность бедра · спина"
              : "Квадрицепсы · ягодицы"
          }}</strong>
          <p>
            {{
              angles[selected]! >= 110
                ? deep
                  ? "Под полусухожильной видна полуперепончатая мышца."
                  : "Снаружи — двуглавая мышца бедра, ближе к центру — полусухожильная."
                : "Поверните к 140°, чтобы увидеть заднюю поверхность бедра и разгибатели спины."
            }}
          </p>
        </div>
        <div class="pair" role="group" aria-label="Слой бедра">
          <button :aria-pressed="!deep" @click="deep = false">
            Поверхность
          </button>
          <button :aria-pressed="deep" @click="deep = true">
            Глубокий слой
          </button>
        </div>
      </template>
      <template v-else-if="'pose' in figure">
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
    <MuscleRoles v-if="single && !inspecting" :roles="exercise.roles" :bench />
    <InspectionPanel
      :raise
      :pulldown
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
        <h2 v-if="single">Камера</h2>
        <h2 v-else>Камера {{ selected + 1 }}</h2>
        <p>
          {{
            single
              ? "Потяните за фигуру для поворота"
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
          :min="bench ? -50 : 0"
          :max="bench ? 90 : 25"
          v-model.number="elevation"
      /></label>
      <button class="reset" @click="reset">↺ Сбросить ракурсы</button>
    </section>
  </main>
</template>
