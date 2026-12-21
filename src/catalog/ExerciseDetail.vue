<script setup lang="ts">
import type { GymRef } from "../profile/gyms";
import { ref, computed, onMounted, onBeforeUnmount } from "vue";
import { t } from "../preferences";
import VariantPicker from "./VariantPicker.vue";
import { useVariant } from "./useVariant";
import type { Playback } from "./variants";
import { subtitle, title, weightLabel } from "./catalog";
import type { ExerciseId } from "../exercises/library";
import type { Journal } from "../training/log";
import type { Page } from "../navigation";
import { useMovement } from "../exercises/presentation/useMovement";
import ExercisePlayer from "./ExercisePlayer.vue";
import UiIcon from "../ui/UiIcon.vue";
import UiButton from "../ui/UiButton.vue";
import Favorite from "./Favorite.vue";

const props = defineProps<{
  id: ExerciseId;
  page: Page;
  journal: Journal;
  gym?: GymRef;
  profileError: boolean;
  changing: boolean;
  positions: Map<ExerciseId, { angle: number; cycle: number }>;
}>();
const emit = defineEmits<{
  back: [];
  variant: [id: ExerciseId];
  favorite: [id: ExerciseId];
  train: [id: ExerciseId];
}>();
const woman = defineModel<boolean>("woman", { required: true });
const quick = computed(() => props.page === "workout");
const added = computed(() =>
  props.journal.draft.some((e) => e.id === props.id),
);
const player = ref<InstanceType<typeof ExercisePlayer>>();
const playback = ref<Playback>();
const { pick, group, pending, unavailable, prepared } = useVariant(
  () => props.id,
  (id) => {
    playback.value = player.value?.capture();
    emit("variant", id);
  },
);
const {
  movement: initial,
  failed,
  retry,
} = useMovement(() => (prepared.value ? undefined : props.id));
const movement = computed(() => prepared.value ?? initial.value);
const variants = computed(() =>
  props.page === "exercises" ? group.value : undefined,
);
const dialog = ref<HTMLDialogElement>();

onMounted(() => dialog.value?.showModal());
onBeforeUnmount(() => {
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
        <VariantPicker
          v-if="variants && !variants.controls"
          :id
          :group="variants"
          :favorites="journal.favorites"
          @pick="pick"
        />
        <Favorite
          :label="t('Избранное', 'Favorite')"
          :active="journal.favorites.includes(id)"
          @click="emit('favorite', id)"
        />
      </div>
      <div class="content">
        <small v-if="!quick"
          >{{ subtitle(id)
          }}<template v-if="variants"> · {{ weightLabel(id) }}</template></small
        >
        <h2 aria-live="polite" id="exercise-name">{{ title(id) }}</h2>
        <VariantPicker
          v-if="variants?.controls"
          :id
          :group="variants"
          :favorites="journal.favorites"
          @pick="pick"
        />
        <small v-if="pending" role="status">{{
          t("Загружаем вариант…", "Loading variant…")
        }}</small>
        <div v-else-if="unavailable" class="row" role="alert">
          <small
            >{{ t("Не удалось открыть", "Could not open") }} «{{
              title(unavailable)
            }}»</small
          >
          <button class="plain" @click="pick(unavailable)">
            {{ t("Повторить", "Retry") }}
          </button>
        </div>
        <ExercisePlayer
          ref="player"
          :playback
          v-if="movement"
          :key="id"
          :motion="movement"
          :id
          :quick
          :gym
          :journal
          :positions
          :profile-error
          :changing
          v-model:woman="woman"
        />
        <div v-else-if="failed" class="stack" role="alert">
          {{
            t(
              "Не удалось загрузить анимацию.",
              "Animation could not be loaded.",
            )
          }}<UiButton variant="secondary" @click="retry">{{
            t("Повторить", "Retry")
          }}</UiButton>
        </div>
        <small v-else role="status">{{
          t("Загружаем анимацию…", "Loading animation…")
        }}</small>
      </div>
      <footer>
        <UiButton
          :disabled="!!pending || (!quick && !added && changing)"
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
  flex-wrap: wrap;
  gap: 4px;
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
.top {
  justify-content: space-between;
}
footer {
  margin-top: auto;
  padding-block: 10px calc(14px + env(safe-area-inset-bottom));
}
footer button {
  width: 100%;
}
@media (max-height: 680px) {
  footer {
    padding-block: 6px calc(6px + env(safe-area-inset-bottom));
  }
}
</style>
