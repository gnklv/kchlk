<script setup lang="ts">
import { transferCycle, type Playback } from "./variants";
import ExerciseNotes from "../profile/ExerciseNotes.vue";
import type { GymRef } from "../profile/gyms";
import { ref, computed, onBeforeUnmount } from "vue";
import { t } from "../preferences";
import type { Movement, ExerciseId } from "../exercises/library";
import type { Journal } from "../training/log";
import { useMotionPlayer } from "../exercises/presentation/useMotionPlayer";
import { useCameraDrag } from "../exercises/presentation/useCameraDrag";
import {
  exerciseViews,
  cameraAt,
} from "../exercises/presentation/exerciseViews";
import ContourFigure from "../exercises/illustration/ContourFigure.vue";
import MuscleRoles from "../exercises/presentation/MuscleRoles.vue";
import UiIcon from "../ui/UiIcon.vue";
import UiSegments from "../ui/UiSegments.vue";
import HistoryLog from "../training/HistoryLog.vue";

const props = defineProps<{
  id: ExerciseId;
  motion: Movement;
  playback?: Playback;
  quick: boolean;
  journal: Journal;
  gym?: GymRef;
  profileError: boolean;
  changing: boolean;
  positions: Map<ExerciseId, { angle: number; cycle: number }>;
}>();
const woman = defineModel<boolean>("woman", { required: true });
const {
  cycle,
  playing,
  holding,
  speed,
  toggle,
  pause,
  trail,
  muscle,
  closeUp,
  exercise,
  figure,
  phase,
} = useMotionPlayer(() => props.motion, props.id, woman);
const setup = exerciseViews[props.id];
const saved = props.positions.get(props.id);
if (saved) cycle.value = saved.cycle;
const angle = ref(saved?.angle ?? setup.presets[0].azimuthDeg);
const camera = computed(() => cameraAt(props.id, angle.value));
const views = computed(() =>
  setup.presets.map((p) => ({ label: p.label, value: p.azimuthDeg })),
);
const drag = useCameraDrag(180);
function rotate(n: number) {
  angle.value = n;
}
const tab = ref(0);
const previous = props.playback;
if (previous) {
  angle.value = previous.angle;
  cycle.value = transferCycle(
    previous.cycle,
    previous.turnaround,
    props.motion.repetition.turnaround,
  );
  tab.value = previous.tab;
  speed.value = previous.speed;
  muscle.value = previous.muscle;
  trail.value = previous.trail;
  closeUp.value = previous.closeUp;
  if (previous.playing) toggle();
}
function capture(): Playback {
  return {
    angle: angle.value,
    cycle: cycle.value,
    turnaround: props.motion.repetition.turnaround,
    playing: playing.value,
    tab: tab.value,
    speed: speed.value,
    muscle: muscle.value,
    trail: trail.value,
    closeUp: closeUp.value,
  };
}
defineExpose({ capture });

const development = import.meta.env.DEV;
onBeforeUnmount(() => {
  props.positions.set(props.id, { angle: angle.value, cycle: cycle.value });
});
</script>
<template>
  <div class="layout" :class="{ quick }">
    <div>
      <section class="stage">
        <div
          class="figure"
          @pointerdown="drag.start($event, angle)"
          @pointermove="drag.move($event, rotate)"
          @lostpointercapture="drag.finish"
        >
          <ContourFigure
            :figure
            :camera
            :description="exercise.name + ', ' + camera.label"
          />
        </div>
        <b class="angle">{{ angle }}°</b>
        <button
          class="plain zoom"
          :aria-label="t('Крупно', 'Close-up')"
          :aria-pressed="closeUp"
          @click="closeUp = !closeUp"
        >
          <UiIcon :name="closeUp ? 'remove' : 'expand'" />
        </button>
        <div v-if="!holding" class="row controls">
          <button
            class="round acid"
            :aria-label="
              playing ? t('Пауза', 'Pause') : t('Воспроизвести', 'Play')
            "
            @click="toggle"
          >
            <UiIcon :name="playing ? 'pause' : 'play'" :filled="!playing" />
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step=".001"
            :aria-label="t('Ход повторения', 'Rep progress')"
            :aria-valuetext="Math.round(cycle * 100) + '% · ' + phase"
            v-model.number="cycle"
            @pointerdown="pause"
            @input="pause"
          />
          <button
            class="plain"
            :aria-label="t('Скорость', 'Speed') + ' ' + speed"
            @click="speed = speed === 1 ? 0.5 : 1"
          >
            {{ speed }}×
          </button>
        </div>
      </section>
      <UiSegments
        class="views"
        v-model="angle"
        :options="views"
        :label="t('Ракурс', 'Camera angle')"
      />
    </div>
    <section v-if="!quick">
      <div
        class="row tabs"
        role="group"
        :aria-label="t('Раздел упражнения', 'Exercise section')"
      >
        <button
          v-for="(name, i) in [
            holding ? t('Положение', 'Position') : t('Движение', 'Movement'),
            t('Мышцы', 'Muscles'),
            t('История', 'History'),
          ]"
          :key="i"
          class="plain"
          :aria-pressed="tab === i"
          @click="tab = i"
        >
          {{ name }}
        </button>
      </div>
      <div v-if="tab === 0" class="stack">
        <div class="row">
          <b>{{ phase }}</b><small v-if="!holding"
            >{{ Math.round(cycle * 100) }}% {{ t("повтора", "of rep") }}</small
          >
        </div>
        <small v-if="holding">{{
          id === "forearmSidePlank"
            ? t(
                "Показана опора на правое предплечье. Держите локоть под плечом, таз на линии корпуса. Дышите ровно. Повторите на другой стороне.",
                "Shown on the right forearm. Keep the elbow under the shoulder and the hips in line with the torso. Breathe steadily. Repeat on the other side.",
              )
            : t(
                "Локти под плечами. Удерживайте корпус на одной линии с ногами и дышите ровно.",
                "Keep elbows under shoulders and your torso in line with your legs. Breathe steadily.",
              )
        }}</small>
        <div class="wrap">
          <button
            class="pill"
            :aria-label="t('Подсветка мышц', 'Muscle highlights')"
            :aria-pressed="muscle"
            @click="muscle = !muscle"
          >
            {{ t("Подсветка", "Muscle highlights") }}</button><button
            class="pill"
            v-if="!holding"
            :aria-pressed="trail"
            @click="trail = !trail"
          >
            {{ t("Дуга", "Path") }}</button
          ><button class="pill" :disabled="changing" @click="woman = !woman">
            {{ woman ? t("Женщина", "Female") : t("Мужчина", "Male") }} ⇄
          </button>
        </div>
        <small v-if="profileError" role="alert">{{
          t("Не удалось сохранить модель", "Could not save model")
        }}</small><label class="row note"
          >{{ t("Поворот", "Rotation")
          }}<input
            type="range"
            min="0"
            max="180"
            :aria-label="t('Поворот', 'Rotation')"
            :aria-valuetext="angle + '°'"
            v-model.number="angle"
          />{{ angle }}°</label
        >
        <ExerciseNotes :id />
        <small v-if="setup.preliminary">{{
          t("Предварительная демонстрация", "Preview")
        }}</small>
        <a v-if="development" :href="setup.labHref"
          >{{ t("Лаборатория ракурсов", "Camera lab") }} ↗</a
        >
      </div>
      <MuscleRoles
        v-else-if="tab === 1"
        expanded
        :roles="exercise.roles"
        :bench="setup.tools === 'bench'"
      />
      <HistoryLog v-else :gym :journal :only="id" />
    </section>
  </div>
</template>
<style scoped>
.stage {
  position: relative;
  background: var(--panel);
  border-radius: 18px;
  padding: 8px 12px 10px;
}
.figure {
  height: clamp(200px, 29dvh, 360px);
  touch-action: pan-y;
  cursor: grab;
  user-select: none;
}
.figure svg {
  width: 100%;
  height: 100%;
  pointer-events: none;
}
.quick .figure {
  height: clamp(160px, 26dvh, 290px);
}
.angle,
.zoom {
  position: absolute;
  top: 4px;
  right: 3px;
}
.angle {
  top: 14px;
  left: 14px;
  right: auto;
  color: var(--muted);
  pointer-events: none;
}
input {
  flex: 1;
  min-width: 0;
  accent-color: var(--indicator);
  height: var(--touch);
  margin: 0;
  cursor: pointer;
}
.pill {
  min-height: var(--touch);
}
.views {
  margin: 12px 0;
}
.views :deep(button) {
  font-size: 13px;
  padding: 3px;
}
.row {
  justify-content: space-between;
  font-size: 14px;
}
.tabs {
  justify-content: start;
  gap: 14px;
  flex-wrap: wrap;
  border-bottom: 1px solid var(--border);
  margin-bottom: 14px;
}
.tabs button {
  color: var(--muted);
  border-bottom: 3px solid transparent;
}
.tabs [aria-pressed="true"] {
  color: var(--indicator);
  border-color: var(--indicator);
}

a {
  color: var(--muted);
  font-size: 13px;
}
@media (max-height: 680px) {
  .layout:not(.quick) .figure {
    height: 26dvh;
  }
  .views {
    margin: 6px 0;
  }
  .tabs {
    margin-bottom: 6px;
  }
}
@media (min-width: 780px) {
  .layout:not(.quick) {
    display: grid;
    grid-template-columns: 1.55fr 1fr;
    gap: 28px;
  }
  .layout:not(.quick) .figure {
    height: clamp(290px, 50dvh, 570px);
  }
}
</style>
