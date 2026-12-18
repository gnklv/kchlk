<script setup lang="ts">
import { t } from "../preferences";
import BrandLogo from "../BrandLogo.vue";
import PreferencesMenu from "../PreferencesMenu.vue";
import {
  exerciseViews,
  exerciseFromLab,
  benchLabViews,
  tricepsView,
} from "../exercises/presentation/exerciseViews";
import type { Camera } from "../exercises/presentation/projection";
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
const initialExercise = exerciseFromLab(params);
const single = ref(!!initialExercise);
const deep = ref(false);
const deepTriceps = ref(false);
const demo = useExerciseDemo();
const { inspecting, current, checks, frame, frameCount, strip, seek } =
  useInspection(demo);
const {
  plates,
  cycle,
  playing,
  holding,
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
const lab = computed(() => exerciseViews[exerciseId.value].lab);
const angles = ref<number[]>([...lab.value.angles]);
const tools = computed(() => exerciseViews[exerciseId.value].tools);
const bench = computed(() => tools.value === "bench");
const raise = computed(() => tools.value === "raise");
const pulldown = computed(() => tools.value === "pulldown");
const deadlift = computed(() => tools.value === "deadlift");
const landmarks = computed(() =>
  deadlift.value ? deadliftFrames(woman.value, exercise.value.movement) : [],
);
const elevation = ref(lab.value.elevation);
const selected = ref(2);
watch(
  lab,
  () => {
    deep.value = exerciseId.value === "seatedPlateLoadedCalfRaise";
    deepTriceps.value = false;
    reset();
  },
  { flush: "sync" },
);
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
function selectView({ azimuthDeg, elevationDeg }: Camera) {
  angles.value[selected.value] = azimuthDeg;
  elevation.value = elevationDeg;
}
if (initialExercise) {
  exerciseId.value = initialExercise;
  if (bench.value && params.has("triceps")) selectView(tricepsView);
  closeUp.value = lab.value.closeUp;
  trail.value = false;
}
function select(index: number) {
  if (!single.value) selected.value = index;
}
function reset() {
  angles.value = [...lab.value.angles];
  elevation.value = lab.value.elevation;
  selected.value = 2;
}
</script>
<template>
  <header>
    <a href="/"><BrandLogo /></a>
    <span>{{ t("Лаборатория ракурсов", "Camera lab") }}</span>
    <div
      v-if="!proportions"
      class="pair modes"
      role="group"
      :aria-label="t('Режим лаборатории', 'Lab mode')"
    >
      <button :aria-pressed="!inspecting" @click="inspecting = false">
        {{ t("Просмотр", "Preview") }}
      </button>
      <button :aria-pressed="inspecting" @click="inspecting = true">
        {{ t("Проверка", "Inspect") }}
      </button>
    </div>
    <a class="back" href="/">{{ t("← К упражнению", "← Back to exercise") }}</a>
    <PreferencesMenu />
  </header>
  <ProportionsLab v-if="proportions" v-model:woman="woman" />
  <main v-else>
    <section class="intro">
      <ExerciseTitle v-model="exerciseId" />

      <div class="tools" :class="{ deadlift: deadlift || tools === 'thrust' }">
        <div class="pair">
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
        <button :aria-pressed="muscle" @click="muscle = !muscle">
          <i />{{ exercise.muscles }}
        </button>
        <button
          v-if="deadlift || tools === 'thrust'"
          :aria-pressed="plates"
          @click="plates = !plates"
        >
          <i class="dash" />{{ t("Диски", "Plates") }}
        </button>
        <button v-if="!holding" :aria-pressed="trail" @click="trail = !trail">
          <i class="dash" />{{ t("Траектория", "Path") }}
        </button>
      </div>
    </section>
    <div class="layout-switch">
      <div
        class="pair"
        role="group"
        :aria-label="t('Вид лаборатории', 'Lab view')"
      >
        <button :aria-pressed="!single" @click="single = false">
          {{ t("Ракурсы", "Views") }}
        </button>
        <button :aria-pressed="single" @click="single = true">
          {{ t("Динамика", "Dynamics") }}
        </button>
        <button @click="openProportions">
          {{ t("Пропорции", "Proportions") }}
        </button>
      </div>
      <div
        v-if="single && !bench"
        class="quick-views"
        role="group"
        :aria-label="t('Ракурс', 'View')"
      >
        <button
          v-for="angle in lab.quick"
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
      :aria-label="t('Ракурсы жима', 'Bench press views')"
    >
      <button
        v-for="v in benchLabViews(exerciseId)"
        :key="v.azimuthDeg + '/' + v.elevationDeg"
        :aria-pressed="
          angles[selected] === v.azimuthDeg && elevation === v.elevationDeg
        "
        @click="selectView(v)"
      >
        {{ v.label }}
      </button>
      <button v-if="single" @click="selectFrame(0)">
        {{ t("Вверху", "Top") }}</button><button
        v-if="single"
        @click="selectFrame(exercise.repetition.turnaround)"
      >
        {{ t("Внизу", "Bottom") }}
      </button>
    </div>
    <div
      class="stage"
      :class="{ focused: closeUp, inspecting, single }"
      role="group"
      :aria-label="
        single
          ? t('Ракурс', 'View')
          : t('Выберите ракурс для настройки', 'Select a view to adjust')
      "
    >
      <button
        v-for="(camera, i) in panels"
        :key="i"
        :aria-pressed="single ? undefined : selected === i"
        :aria-label="
          single
            ? t('Поворот, ', 'Rotation, ') + camera.azimuthDeg + '°'
            : `${t('Камера', 'Camera')} ${i + 1}, ${camera.azimuthDeg}°`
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
        <span v-if="inspecting && !current" class="figure">{{
          t("Поза недостижима", "Pose unreachable")
        }}</span>
        <ContourFigure
          v-else
          class="figure"
          :deep="bench ? deepTriceps : deep"
          :figure
          :camera
        >
          <SkeletonLayer v-if="inspecting && current" :pose="current" :camera />
        </ContourFigure>
      </button>
    </div>
    <div v-if="!holding" class="player">
      <button
        class="play"
        :aria-label="playing ? t('Пауза', 'Pause') : t('Воспроизвести', 'Play')"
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
        :aria-label="t('Ход повторения', 'Rep progress')"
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
        :aria-label="t('Скорость воспроизведения', 'Playback speed')"
        @click="speed = speed === 1 ? 0.5 : 1"
      >
        {{ speed }}×
      </button>
    </div>
    <div
      v-if="deadlift && single && !inspecting"
      class="pair deadlift-frames"
      role="group"
      :aria-label="t('Точки повторения', 'Key positions')"
    >
      <button
        v-for="mark in landmarks"
        :key="mark.cycle"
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
          <strong>{{ t("Трицепс · 3 головки", "Triceps · 3 heads") }}</strong>
          <p>
            {{
              deepTriceps
                ? t(
                    "Медиальная головка под длинной и латеральной.",
                    "The medial head lies beneath the long and lateral heads.",
                  )
                : t(
                    "Длинная и латеральная головки идут к локтю по задней стороне руки.",
                    "The long and lateral heads run down the back of the arm toward the elbow.",
                  )
            }}
          </p>
        </div>
        <div
          class="pair"
          role="group"
          :aria-label="t('Слой трицепса', 'Triceps layer')"
        >
          <button
            :aria-pressed="
              angles[selected] === tricepsView.azimuthDeg &&
              elevation === tricepsView.elevationDeg
            "
            @click="selectView(tricepsView)"
          >
            {{ t("Вид снизу", "From below") }}
          </button>
          <button :aria-pressed="!deepTriceps" @click="deepTriceps = false">
            {{ t("Поверхность", "Surface") }}
          </button>
          <button :aria-pressed="deepTriceps" @click="deepTriceps = true">
            {{ t("Глубокий слой", "Deep layer") }}
          </button>
        </div>
      </template>
      <template
        v-else-if="
          'press' in figure ||
          'standingPress' in figure ||
          'pushdown' in figure ||
          'ezExtension' in figure ||
          'ropeExtension' in figure
        "
        ><div
          v-if="
            'pushdown' in figure ||
            'ezExtension' in figure ||
            'ropeExtension' in figure
          "
        >
          <strong>{{
            deep
              ? t("Медиальная головка трицепса", "Medial triceps head")
              : t(
                  "Длинная и латеральная головки трицепса",
                  "Long and lateral triceps heads",
                )
          }}</strong>
          <p>
            {{
              "ezExtension" in figure
                ? t(
                    "Сбоку видно, как гриф опускается ко лбу без касания. Плечи остаются неподвижными, движение происходит в локтях.",
                    "From the side, watch the bar stop just short of the forehead. Keep the upper arms still and bend at the elbows.",
                  )
                : "ropeExtension" in figure
                  ? t(
                      "Держите плечи рядом с головой. При разгибании локтей концы каната слегка расходятся.",
                      "Keep the upper arms alongside the head. The rope ends separate slightly as the elbows extend.",
                    )
                  : t(
                      "Сбоку проследите за локтями. Они остаются у корпуса, пока предплечья поворачиваются. Сзади лучше видны головки трицепса.",
                      "From the side, watch the elbows stay by the torso as the forearms rotate. Turn to the rear to inspect the triceps heads.",
                    )
            }}
          </p>
        </div>
        <div v-else>
          <strong>{{ t("Дельты и трицепс", "Deltoids and triceps") }}</strong>
          <p>
            {{
              t(
                "Спереди сравните траектории гантелей. Сбоку видно, что локти чуть впереди корпуса, а спина остаётся на опоре.",
                "Compare the dumbbell paths from the front. From the side, watch the elbows stay slightly forward while the back stays supported.",
              )
            }}
          </p>
        </div>
        <div
          class="pair"
          role="group"
          :aria-label="t('Слой трицепса', 'Triceps layer')"
        >
          <button :aria-pressed="!deep" @click="deep = false">
            {{ t("Поверхность", "Surface") }}</button><button
            :aria-pressed="deep"
            @click="deep = true"
          >
            {{ t("Глубокий слой", "Deep layer") }}
          </button>
        </div></template
      >
      <template v-else-if="'raise' in figure">
        <div>
          <strong>{{
            t("Средняя часть дельтовидной мышцы", "Lateral deltoid")
          }}</strong>
          <p>
            {{
              t(
                "Спереди сравните высоту локтей. Сбоку видно, как руки движутся чуть впереди корпуса. Дуга показывает путь правой гантели.",
                "Compare elbow height from the front. From the side, notice how the arms move slightly in front of the torso. The arc traces the right dumbbell.",
              )
            }}
          </p>
        </div>
      </template>
      <div v-else-if="'freeRow' in figure">
        <strong>{{
          t("Широчайшие и середина спины", "Lats and mid-back")
        }}</strong>
        <p>
          {{
            figure.freeRow.kind === "single"
              ? t(
                  "На модели работает правая рука. Левая ладонь и колено остаются на скамье.",
                  "The right arm rows while the left palm and knee stay on the bench.",
                )
              : figure.freeRow.kind === "supported"
                ? t(
                    "Грудь остаётся на скамье. Оба локтя идут назад вдоль корпуса.",
                    "The chest stays on the pad as both elbows move back alongside the torso.",
                  )
                : t(
                    "Наклон корпуса сохраняется, гриф движется к животу.",
                    "The torso holds its angle while the bar moves toward the abdomen.",
                  )
          }}
        </p>
      </div>
      <template
        v-else-if="'cablePull' in figure && figure.cablePull.station === 'low'"
        ><div>
          <strong>{{
            t("Широчайшие и середина спины", "Lats and mid-back")
          }}</strong>
          <p>
            {{
              t(
                "Сбоку видно, как рукоять идёт к животу. Сзади проследите за сведением лопаток и движением локтей вдоль корпуса.",
                "From the side, follow the handle toward the abdomen. From behind, watch the shoulder blades draw together and the elbows travel close to the body.",
              )
            }}
          </p>
        </div></template
      ><template v-else-if="'cablePull' in figure">
        <div>
          <strong>{{ t("Широчайшие мышцы спины", "Latissimus dorsi") }}</strong>
          <p>
            {{
              t(
                "Сзади видно движение плеч и локтей. Сбоку проследите путь рукояти перед лицом к верхней части груди.",
                "Watch the shoulders and elbows from behind. From the side, follow the bar as it passes in front of the face toward the upper chest.",
              )
            }}
          </p>
        </div>
      </template>
      <template v-else-if="'thrust' in figure || 'bridge' in figure"
        ><div>
          <strong>{{ t("Большая ягодичная мышца", "Gluteus maximus") }}</strong>
          <p>
            {{
              t(
                "Сбоку проследите за подъёмом таза. В верхней точке плечи, таз и колени образуют одну линию. Скройте диски, чтобы увидеть движение бедра.",
                "Watch the hips rise from the side. The shoulders, hips and knees line up at the top. Hide the plates to inspect hip motion.",
              )
            }}
          </p>
        </div></template
      ><template v-else-if="'deadlift' in figure || 'dumbbellHinge' in figure">
        <div>
          <strong>{{
            angles[selected]! >= 110
              ? t(
                  "Ягодицы · задняя поверхность бедра · спина",
                  "Glutes · hamstrings · back",
                )
              : "deadlift" in figure && figure.deadlift.kneeDrive
                ? t("Квадрицепсы · ягодицы", "Quads · glutes")
                : t("Ягодицы · задняя поверхность бедра", "Glutes · hamstrings")
          }}</strong>
          <p>
            {{
              angles[selected]! >= 110
                ? deep
                  ? t(
                      "Под полусухожильной видна полуперепончатая мышца.",
                      "The semimembranosus is visible beneath the semitendinosus.",
                    )
                  : t(
                      "Снаружи — двуглавая мышца бедра, ближе к центру — полусухожильная.",
                      "The biceps femoris lies on the outside, the semitendinosus closer to the midline.",
                    )
                : t(
                    "Поверните к 140°, чтобы увидеть заднюю поверхность бедра и разгибатели спины.",
                    "Rotate to 140° to see the hamstrings and spinal erectors.",
                  )
            }}
          </p>
        </div>
        <div
          class="pair"
          role="group"
          :aria-label="t('Слой бедра', 'Thigh layer')"
        >
          <button :aria-pressed="!deep" @click="deep = false">
            {{ t("Поверхность", "Surface") }}
          </button>
          <button :aria-pressed="deep" @click="deep = true">
            {{ t("Глубокий слой", "Deep layer") }}
          </button>
        </div>
      </template>
      <template
        v-else-if="
          'hammer' in figure ||
          'barCurl' in figure ||
          'inclineCurl' in figure ||
          'seatedCalf' in figure ||
          ('lowCable' in figure && figure.lowCable.kind === 'hip') ||
          'seatedCurl' in figure ||
          'legCurl' in figure ||
          'calfRaise' in figure
        "
      >
        <div v-if="'lowCable' in figure">
          <strong>{{
            deep
              ? t("Малая ягодичная мышца", "Gluteus minimus")
              : t("Средняя ягодичная мышца", "Gluteus medius")
          }}</strong>
          <p>
            {{
              t(
                "Отводите правую ногу в сторону, удерживая таз ровно. Манжета закреплена над лодыжкой.",
                "Move the right leg out to the side with the pelvis level. The cuff sits above the ankle.",
              )
            }}
          </p>
        </div>
        <div v-else-if="'barCurl' in figure || 'inclineCurl' in figure">
          <strong>{{
            deep ? t("Плечевая мышца", "Brachialis") : t("Бицепс", "Biceps")
          }}</strong>
          <p>
            {{
              "inclineCurl" in figure
                ? t(
                    "Прижмите спину к скамье. Плечи остаются неподвижными, предплечья движутся по дуге.",
                    "Keep your back against the bench and upper arms still as your forearms travel in an arc.",
                  )
                : t(
                    "Ладони направлены вверх. Оба локтя остаются у корпуса.",
                    "Palms face up. Keep both elbows by your sides.",
                  )
            }}
          </p>
        </div>
        <div v-else-if="'hammer' in figure">
          <strong>{{
            deep
              ? t("Плечевая мышца", "Brachialis")
              : t("Бицепс и плечелучевая мышца", "Biceps and brachioradialis")
          }}</strong>
          <p>
            {{
              deep
                ? t(
                    "Плечевая мышца лежит под бицепсом и сгибает локоть.",
                    "The brachialis beneath the biceps flexes the elbow.",
                  )
                : t(
                    "Ладони обращены друг к другу. Плечелучевая мышца проходит по предплечью со стороны большого пальца.",
                    "Palms face each other. The brachioradialis runs along the thumb side of the forearm.",
                  )
            }}
          </p>
        </div>
        <div v-else-if="'legCurl' in figure || 'seatedCurl' in figure">
          <strong>{{ t("Задняя поверхность бедра", "Hamstrings") }}</strong>
          <p>
            {{
              deep
                ? t(
                    "Под полусухожильной видна полуперепончатая мышца.",
                    "The semimembranosus lies beneath the semitendinosus.",
                  )
                : t(
                    "Снаружи — двуглавая мышца бедра, изнутри — полусухожильная.",
                    "The biceps femoris lies laterally and the semitendinosus medially.",
                  )
            }}
          </p>
        </div>
        <div v-else>
          <strong>{{
            deep
              ? t("Камбаловидная мышца", "Soleus")
              : t("Икроножная мышца", "Gastrocnemius")
          }}</strong>
          <p>
            {{
              deep
                ? t(
                    "Камбаловидная мышца лежит под икроножной.",
                    "The soleus lies beneath the gastrocnemius.",
                  )
                : t(
                    "Сзади видны обе головки икроножной мышцы.",
                    "Both heads of the gastrocnemius are visible from the rear.",
                  )
            }}
          </p>
        </div>
        <div
          class="pair"
          role="group"
          :aria-label="t('Слой мышц', 'Muscle layer')"
        >
          <button :aria-pressed="!deep" @click="deep = false">
            {{ t("Поверхность", "Surface") }}
          </button>
          <button :aria-pressed="deep" @click="deep = true">
            {{ t("Глубокий слой", "Deep layer") }}
          </button>
        </div>
      </template>
      <div v-else-if="'reverseFly' in figure">
        <strong>{{
          t(
            "Задняя дельта и средняя часть трапеции",
            "Posterior deltoid and middle trapezius",
          )
        }}</strong>
        <p>
          {{
            t(
              "Разводите руки в стороны, сохраняя контакт груди с опорой.",
              "Open the arms to the sides while keeping the chest against the pad.",
            )
          }}
        </p>
      </div>
      <div v-else-if="'lowCable' in figure">
        <strong>{{ t("Средняя дельта", "Middle deltoid") }}</strong>
        <p>
          {{
            t(
              "Поднимайте правую руку в сторону. Левой рукой держитесь за стойку.",
              "Raise the right arm out to the side. Hold the upright with your left hand.",
            )
          }}
        </p>
      </div>
      <div v-else-if="'fly' in figure">
        <strong>{{ t("Большая грудная мышца", "Pectoralis major") }}</strong>
        <p>
          {{
            t(
              "Сводите руки по дуге, сохраняя небольшой сгиб в локтях.",
              "Bring your arms together in an arc with a slight, steady elbow bend.",
            )
          }}
        </p>
      </div>
      <div v-else-if="'assisted' in figure || 'straightArm' in figure">
        <strong>{{ t("Широчайшие мышцы спины", "Latissimus dorsi") }}</strong>
        <p>
          {{
            "assisted" in figure
              ? t(
                  "Ладони обращены друг к другу. Платформа под коленями поднимается вместе с корпусом.",
                  "Palms face each other. The knee pad rises with the torso.",
                )
              : t(
                  "Ведите рукоять к бёдрам, сохраняя угол в локтях.",
                  "Sweep the bar toward your thighs with a steady elbow angle.",
                )
          }}
        </p>
      </div>
      <div v-else-if="'pullUp' in figure">
        <strong>{{ t("Широчайшие мышцы спины", "Latissimus dorsi") }}</strong>
        <p>
          {{
            t(
              "Кисти остаются на перекладине. Дуга показывает подъём плеча относительно турника.",
              "The hands stay on the bar. The arc tracks the shoulder relative to the bar.",
            )
          }}
        </p>
      </div>
      <div v-else-if="'sidePlank' in figure">
        <strong>{{ t("Косые мышцы живота", "Obliques") }}</strong>
        <p>
          {{
            t(
              "Опора на правое предплечье. Косые мышцы помогают удерживать таз на линии корпуса.",
              "Supported on the right forearm. The obliques help keep the hips in line with the torso.",
            )
          }}
        </p>
      </div>
      <div v-else-if="holding">
        <strong>{{
          t("Прямая и косые мышцы живота", "Rectus abdominis and obliques")
        }}</strong>
        <p>
          {{
            t(
              "Мышцы живота удерживают корпус от прогиба.",
              "The abdominals resist extension of the trunk.",
            )
          }}
        </p>
      </div>
      <div v-else-if="'crunch' in figure">
        <strong>{{ t("Прямая мышца живота", "Rectus abdominis") }}</strong>
        <p>
          {{
            t(
              "Рёбра приближаются к тазу, лопатки отрываются от пола. Следите за дугой плеча сбоку.",
              "The ribs move toward the pelvis as the shoulder blades lift. Follow the shoulder arc from the side.",
            )
          }}
        </p>
      </div>
      <template
        v-else-if="
          'hack' in figure ||
          'goblet' in figure ||
          'splitSquat' in figure ||
          'lunge' in figure ||
          'sled' in figure ||
          'pose' in figure ||
          'legExtension' in figure
        "
      >
        <template
          v-if="
            'sled' in figure ||
            'legExtension' in figure ||
            angles[selected]! < 110
          "
        >
          <div>
            <strong>{{
              t("Квадрицепс · 4 головки", "Quadriceps · 4 heads")
            }}</strong>
            <p>
              {{
                deep
                  ? t(
                      "Под прямой мышцей видна промежуточная широкая.",
                      "The vastus intermedius is visible beneath the rectus femoris.",
                    )
                  : t(
                      "В центре прямая мышца, по бокам — медиальная и латеральная широкие.",
                      "The rectus femoris lies between the vastus medialis and vastus lateralis.",
                    )
              }}
            </p>
          </div>
          <div
            class="pair"
            role="group"
            :aria-label="t('Слой квадрицепса', 'Quadriceps layer')"
          >
            <button :aria-pressed="!deep" @click="deep = false">
              {{ t("Поверхность", "Surface") }}
            </button>
            <button :aria-pressed="deep" @click="deep = true">
              {{ t("Глубокий слой", "Deep layer") }}
            </button>
          </div>
        </template>
        <div v-else>
          <strong>{{ t("Большая ягодичная мышца", "Gluteus maximus") }}</strong>
          <p>
            {{
              t(
                "Волокна идут от таза вниз и наружу к бедру.",
                "The fibers run down and outward from the pelvis to the thigh.",
              )
            }}
          </p>
        </div>
      </template>
      <div v-else>
        <strong>{{ t("Бицепс · 2 головки", "Biceps · 2 heads") }}</strong>
        <p>
          {{
            angles[selected]! >= 110
              ? t(
                  "Поверните модель к 0°, чтобы увидеть обе головки.",
                  "Rotate the model to 0° to see both heads.",
                )
              : t(
                  "Длинная головка снаружи, короткая — ближе к корпусу.",
                  "The long head is on the outside, the short head closer to the torso.",
                )
          }}
        </p>
      </div>
    </section>
    <MuscleRoles v-if="single && !inspecting" :roles="exercise.roles" :bench />
    <InspectionPanel
      :holding
      :overhead="'standingPress' in figure"
      :pull-up="'pullUp' in figure || 'assisted' in figure"
      :lunge="'lunge' in figure || 'splitSquat' in figure"
      :sled="'sled' in figure || 'hack' in figure"
      :horizontal="
        'sidePlank' in figure ||
        'ezExtension' in figure ||
        'bridge' in figure ||
        'inclineCurl' in figure ||
        'reverseFly' in figure ||
        'fly' in figure ||
        'legCurl' in figure ||
        'crunch' in figure
      "
      :leg-extension="
        'seatedCalf' in figure ||
        'legExtension' in figure ||
        'seatedCurl' in figure
      "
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
        <h2 v-if="single">{{ t("Камера", "Camera") }}</h2>
        <h2 v-else>{{ t("Камера", "Camera") }} {{ selected + 1 }}</h2>
        <p>
          {{
            single
              ? t(
                  "Потяните за фигуру для поворота",
                  "Drag the figure to rotate",
                )
              : t("Выберите фигуру для настройки", "Select a figure to adjust")
          }}
        </p>
      </div>
      <label
        >{{ t("Азимут", "Azimuth") }}
        <span class="value">{{ angles[selected] }}°</span>
        <input
          :aria-label="t('Азимут', 'Azimuth')"
          type="range"
          min="0"
          max="180"
          v-model.number="angles[selected]"
      /></label>
      <label
        >{{ t("Подъём всех камер", "All camera elevations") }}
        <span class="value">{{ elevation }}°</span>
        <input
          :aria-label="t('Подъём всех камер', 'All camera elevations')"
          type="range"
          :min="lab.range[0]"
          :max="lab.range[1]"
          v-model.number="elevation"
      /></label>
      <button class="reset" @click="reset">
        {{ t("↺ Сбросить ракурсы", "↺ Reset views") }}
      </button>
    </section>
  </main>
</template>
