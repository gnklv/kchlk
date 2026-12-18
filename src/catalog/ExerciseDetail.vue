<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { t } from "../preferences";
import { subtitle } from "./catalog";
import type { ExerciseId } from "../exercises/domain/movements";
import type { Journal } from "../training/log";
import type { Page } from "../navigation";
import { useExerciseDemo } from "../exercises/presentation/useExerciseDemo";
import { useCameraDrag } from "../exercises/presentation/useCameraDrag";
import {
  exerciseViews,
  cameraAt,
} from "../exercises/presentation/exerciseViews";
import ContourFigure from "../exercises/illustration/ContourFigure.vue";
import MuscleRoles from "../exercises/presentation/MuscleRoles.vue";
import UiIcon from "../ui/UiIcon.vue";
import UiButton from "../ui/UiButton.vue";
import UiSegments from "../ui/UiSegments.vue";
import Favorite from "./Favorite.vue";
import HistoryLog from "../training/HistoryLog.vue";
const props = defineProps<{
  id: ExerciseId;
  page: Page;
  journal: Journal;
  profileError: boolean;
  changing: boolean;
  positions: Map<ExerciseId, { angle: number; cycle: number }>;
}>();
const emit = defineEmits<{
  back: [];
  favorite: [id: ExerciseId];
  train: [id: ExerciseId];
}>();
const woman = defineModel<boolean>("woman", { required: true });
const quick = computed(() => props.page === "workout");
const added = computed(() =>
  props.journal.draft.some((e) => e.id === props.id),
);
const {
  cycle,
  playing,
  speed,
  toggle,
  pause,
  trail,
  muscle,
  closeUp,
  exercise,
  figure,
  phase,
} = useExerciseDemo(props.id, woman);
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
const dialog = ref<HTMLDialogElement>();
const development = import.meta.env.DEV;
onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => {
  props.positions.set(props.id, { angle: angle.value, cycle: cycle.value });
  dialog.value?.close();
});
let startY = 0;
function begin(event: PointerEvent) {
  if (!quick.value) return;
  startY = event.clientY;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
}
function end(event: PointerEvent) {
  if (quick.value && event.clientY - startY > 55) emit("back");
}
</script>
<template>
  <dialog
    ref="dialog"
    :class="quick ? 'drawer' : 'full'"
    aria-labelledby="exercise-name"
    @cancel.prevent="emit('back')"
    @click.self="quick && emit('back')"
  >
    <div class="detail">
      <div v-if="quick" class="handle" @pointerdown="begin" @pointerup="end" />
      <div class="row top">
        <button class="plain" @click="emit('back')">
          <UiIcon :name="quick ? 'close' : 'back'" />{{
            quick
              ? t("Закрыть", "Close")
              : page === "history"
                ? t("История", "History")
                : t("Упражнения", "Exercises")
          }}
        </button>
        <Favorite
          :label="t('Избранное', 'Favorite')"
          :active="journal.favorites.includes(id)"
          @click="emit('favorite', id)"
        />
      </div>
      <div class="content">
        <small v-if="!quick">{{ subtitle(id) }}</small>
        <h2 id="exercise-name">{{ exercise.name }}</h2>
        <div class="layout">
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
              <div class="row controls">
                <button
                  class="round acid"
                  :aria-label="
                    playing ? t('Пауза', 'Pause') : t('Воспроизвести', 'Play')
                  "
                  @click="toggle"
                >
                  <UiIcon
                    :name="playing ? 'pause' : 'play'"
                    :filled="!playing"
                  />
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step=".001"
                  :aria-label="t('Ход повторения', 'Rep progress')"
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
            <div class="row tabs">
              <button
                v-for="(name, i) in [
                  t('Движение', 'Movement'),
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
                <b>{{ phase }}</b><small
                  >{{ Math.round(cycle * 100) }}%
                  {{ t("повтора", "of rep") }}</small
                >
              </div>
              <div class="wrap">
                <button
                  class="pill"
                  :aria-pressed="muscle"
                  @click="muscle = !muscle"
                >
                  {{ t("Мышцы", "Muscles") }}</button><button
                  class="pill"
                  :aria-pressed="trail"
                  @click="trail = !trail"
                >
                  {{ t("Дуга", "Path") }}</button
                ><button
                  class="pill"
                  :disabled="changing"
                  @click="woman = !woman"
                >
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
                  v-model.number="angle"
                />{{ angle }}°</label
              >
              <small v-if="setup.preliminary">{{
                t("Предварительная демонстрация", "Preview")
              }}</small>
              <a v-if="development" :href="'/lab?' + setup.labParam"
                >{{ t("Лаборатория ракурсов", "Camera lab") }} ↗</a
              >
            </div>
            <MuscleRoles
              v-else-if="tab === 1"
              expanded
              :roles="exercise.roles"
              :bench="id === 'barbellBenchPress'"
            />
            <HistoryLog v-else :sessions="journal.sessions" :only="id" />
          </section>
        </div>
      </div>
      <footer>
        <UiButton
          :icon="quick || added ? undefined : 'plus'"
          @click="quick ? emit('back') : emit('train', id)"
          >{{
            quick
              ? t("Вернуться к подходу", "Back to set")
              : added
                ? t("К тренировке", "Go to workout")
                : t("В тренировку", "Add to workout")
          }}</UiButton
        >
      </footer>
    </div>
  </dialog>
</template>
<style scoped>
.full {
  width: 100%;
  max-width: none;
  height: 100dvh;
  max-height: none;
}
.detail {
  display: flex;
  flex-direction: column;
  max-width: 960px;
  margin: auto;
  height: 100%;
  padding-top: env(safe-area-inset-top);
}
.drawer {
  max-height: 92dvh;
}
.drawer .detail {
  max-height: 92dvh;
  height: auto;
}
.handle {
  padding: 8px;
  touch-action: none;
  cursor: grab;
}
.handle:before {
  content: "";
  display: block;
  margin: auto;
  width: 44px;
  height: 4px;
  border-radius: 9px;
  background: var(--border);
}
.top,
.content,
footer {
  padding-inline: var(--pad);
}
.top {
  padding-block: 5px;
}
.top button:last-child {
  margin-right: -10px;
}
.content {
  overflow: auto;
  overscroll-behavior: contain;
}
h2 {
  margin: 6px 0 14px;
  font-size: clamp(28px, 8.6vw, 42px);
}
.drawer h2 {
  font-size: clamp(24px, 7.5vw, 32px);
  margin-top: 0;
}
.drawer .top {
  padding-block: 0;
}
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
.drawer .figure {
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
  height: 30px;
  margin: 0;
  cursor: pointer;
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
  gap: 17px;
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
footer {
  margin-top: auto;
  padding-block: 10px calc(14px + env(safe-area-inset-bottom));
}
footer button {
  width: 100%;
}
a {
  color: var(--muted);
  font-size: 13px;
}
@media (max-height: 680px) {
  .full .figure {
    height: 26dvh;
  }
  .views {
    margin: 6px 0;
  }
  .tabs {
    margin-bottom: 6px;
  }
  footer {
    padding-block: 6px calc(6px + env(safe-area-inset-bottom));
  }
}
@media (min-width: 780px) {
  .full .layout {
    display: grid;
    grid-template-columns: 1.55fr 1fr;
    gap: 28px;
  }
  .full .figure {
    height: clamp(290px, 50dvh, 570px);
  }
}
</style>
